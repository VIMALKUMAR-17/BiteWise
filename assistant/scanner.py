
"""Food-image analysis using Gemini or Groq vision providers."""

import base64
import json
import logging
import re
import time

from django.conf import settings
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import UserRateThrottle

logger = logging.getLogger(__name__)

MAX_GEMINI_ATTEMPTS = 3
RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}


class ScanThrottle(UserRateThrottle):
    scope = "food_scan"


class FoodImageSerializer(serializers.Serializer):
    image = serializers.ImageField()

    def validate_image(self, image):
        max_bytes = settings.MAX_IMAGE_UPLOAD_MB * 1024 * 1024

        if image.size > max_bytes:
            raise serializers.ValidationError(
                f"Image must be {settings.MAX_IMAGE_UPLOAD_MB} MB or smaller."
            )

        if image.content_type not in settings.ALLOWED_IMAGE_TYPES:
            raise serializers.ValidationError(
                "Upload a JPG, PNG or WEBP image."
            )

        try:
            image.seek(0)

            with Image.open(image) as opened:
                if opened.format not in ("JPEG", "PNG", "WEBP"):
                    raise serializers.ValidationError(
                        "Upload a JPG, PNG or WEBP image."
                    )

                if opened.width > 6000 or opened.height > 6000:
                    raise serializers.ValidationError(
                        "Image dimensions must be 6000 x 6000 pixels or smaller."
                    )

                opened.verify()

            image.seek(0)

        except (
            UnidentifiedImageError,
            OSError,
            Image.DecompressionBombError,
        ):
            raise serializers.ValidationError(
                "The uploaded file is not a valid image."
            )

        return image


def _parse_json(text):
    """Parse a JSON object returned by an AI provider."""
    text = (text or "").strip()

    if text.startswith("```"):
        text = re.sub(
            r"^```(?:json)?\s*|\s*```$",
            "",
            text,
            flags=re.IGNORECASE,
        )

    start = text.find("{")
    end = text.rfind("}")

    if start < 0 or end <= start:
        raise ValueError(
            "The vision provider returned an unreadable response."
        )

    payload = json.loads(text[start:end + 1])

    if not isinstance(payload, dict):
        raise ValueError("The vision provider returned invalid JSON.")

    return payload


def _food_prompt():
    return (
        "Identify the distinct foods visibly present in this image. "
        "Estimate portion size in grams only when a reasonable visual "
        "estimate is possible; mark it as an estimate. "
        "Return JSON with this exact shape: "
        '{"items":[{"name":"food name","confidence":0.0,"portion_g":0,'
        '"portion_is_estimate":true,"description":"short visual description"}],'
        '"meal_description":"one short sentence","caveats":["uncertainty or empty"]}. '
        "Confidence must be between 0 and 1. Portion_g must be a number "
        "from 0 to 5000; use 0 if it cannot be estimated. "
        "Return an empty items array if no food is identifiable. "
        "Count visible items carefully. Do not invent hidden ingredients, "
        "brands, exact weights, calories or macronutrients."
    )


def _clean_scan_result(payload):
    """Validate and normalize provider output for the existing API."""
    items = payload.get("items", [])

    if not isinstance(items, list):
        raise ValueError(
            "The vision provider returned an invalid food list."
        )

    cleaned = []

    for item in items[:12]:
        if (
            not isinstance(item, dict)
            or not isinstance(item.get("name"), str)
            or not item["name"].strip()
        ):
            continue

        try:
            confidence = max(
                0.0,
                min(1.0, float(item.get("confidence", 0))),
            )

            portion = max(
                0.0,
                min(5000.0, float(item.get("portion_g", 0))),
            )

        except (TypeError, ValueError):
            confidence = 0.0
            portion = 0.0

        cleaned.append({
            "name": item["name"].strip()[:120],
            "confidence": round(confidence, 2),
            "portion_g": round(portion, 1),
            "portion_is_estimate": bool(
                item.get("portion_is_estimate", True)
            ),
            "description": str(
                item.get("description", "")
            )[:240],
        })

    caveats = payload.get("caveats", [])

    if not isinstance(caveats, list):
        caveats = []

    return {
        "items": cleaned,
        "meal_description": str(
            payload.get("meal_description", "")
        )[:500],
        "caveats": [
            str(value)[:240]
            for value in caveats[:5]
        ],
        "disclaimer": (
            "Image recognition and portion sizes are estimates. Confirm foods "
            "and quantities before logging; nutrition values are not calculated "
            "in this scan."
        ),
    }


def _is_retryable_gemini_error(exc):
    """Check whether a Gemini API error is temporary."""
    try:
        from google.genai import errors

        if not isinstance(exc, errors.APIError):
            return False

        return getattr(exc, "code", None) in RETRYABLE_STATUS_CODES

    except ImportError:
        return False


def _generate_with_gemini_retry(client, model, contents, config):
    """Call Gemini with limited retries for temporary API errors."""
    for attempt in range(1, MAX_GEMINI_ATTEMPTS + 1):
        try:
            return client.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )

        except Exception as exc:
            if (
                not _is_retryable_gemini_error(exc)
                or attempt == MAX_GEMINI_ATTEMPTS
            ):
                raise

            delay = 2 ** attempt

            logger.warning(
                "Gemini temporarily unavailable (attempt %s/%s).",
                attempt,
                MAX_GEMINI_ATTEMPTS,
            )

            time.sleep(delay)


def _analyze_with_gemini(raw, mime_type):
    """Analyze an image using the existing Gemini integration."""
    if not settings.GEMINI_API_KEY:
        raise RuntimeError(
            "Gemini is not configured. Check GEMINI_API_KEY in backend/.env."
        )

    from google import genai
    from google.genai import types

    client = genai.Client(
        api_key=settings.GEMINI_API_KEY
    )

    contents = [
        types.Part.from_bytes(
            data=raw,
            mime_type=mime_type,
        ),
        types.Part.from_text(
            text=_food_prompt()
        ),
    ]

    config = types.GenerateContentConfig(
        system_instruction=(
            "You identify visible foods from meal photographs. "
            "Be conservative and accurate. Do not invent hidden "
            "ingredients, brands, exact weights, or nutrition facts. "
            "If uncertain, say so. Return only valid JSON."
        ),
        response_mime_type="application/json",
        temperature=0,
        max_output_tokens=900,
    )

    response = _generate_with_gemini_retry(
        client=client,
        model=settings.GEMINI_VISION_MODEL,
        contents=contents,
        config=config,
    )

    return _parse_json(response.text or "")


def _analyze_with_groq(raw, mime_type):
    """Analyze an image using Groq vision."""
    if not settings.GROQ_API_KEY:
        raise RuntimeError(
            "Groq is not configured. Check GROQ_API_KEY in backend/.env."
        )

    from groq import Groq

    client = Groq(
        api_key=settings.GROQ_API_KEY,
        timeout=60.0,
        max_retries=0,
    )

    encoded_image = base64.b64encode(raw).decode("utf-8")

    image_url = (
        f"data:{mime_type};base64,{encoded_image}"
    )

    response = client.chat.completions.create(
        model=settings.GROQ_VISION_MODEL,
        messages=[
            {
                "role": "system",
                "content": (
                    "You identify visible foods from meal photographs. "
                    "Be conservative and accurate. Count only visible items. "
                    "Do not invent hidden ingredients, brands, exact weights, "
                    "or nutrition facts. Return a JSON object only."
                ),
            },
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": _food_prompt(),
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": image_url,
                        },
                    },
                ],
            },
        ],
        response_format={
            "type": "json_object",
        },
        temperature=0,
        max_completion_tokens=900,
    )

    result = response.choices[0].message.content

    return _parse_json(result or "")


def analyze_food_image(image):
    """Identify foods using the provider selected in settings."""
    provider = settings.AI_PROVIDER.strip().lower()

    if provider not in ("gemini", "groq"):
        raise RuntimeError(
            "Unsupported AI provider. Choose gemini or groq."
        )

    image.seek(0)
    raw = image.read()

    if not raw:
        raise ValueError("The uploaded image is empty.")

    mime_type = image.content_type

    if provider == "gemini":
        payload = _analyze_with_gemini(raw, mime_type)

    else:
        payload = _analyze_with_groq(raw, mime_type)

    return _clean_scan_result(payload)


class FoodScanView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [ScanThrottle]

    def post(self, request):
        serializer = FoodImageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = analyze_food_image(
                serializer.validated_data["image"]
            )

        except RuntimeError as exc:
            logger.error(
                "Food scan configuration error: %s",
                str(exc),
            )

            return Response(
                {"detail": str(exc)},
                status=503,
            )

        except Exception as exc:
            logger.exception(
                "Food scan failed: %s",
                type(exc).__name__,
            )

            return Response(
                {
                    "detail": (
                        "Food image scanning is temporarily unavailable. "
                        "Please try again shortly."
                    )
                },
                status=502,
            )

        return Response(result)
