"""Phase 5 food-image analysis using a server-side vision provider."""
import base64
import json
import re
from io import BytesIO

from django.conf import settings
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import UserRateThrottle


class ScanThrottle(UserRateThrottle):
    scope = "food_scan"


class FoodImageSerializer(serializers.Serializer):
    image = serializers.ImageField()

    def validate_image(self, image):
        max_bytes = settings.MAX_IMAGE_UPLOAD_MB * 1024 * 1024
        if image.size > max_bytes:
            raise serializers.ValidationError(f"Image must be {settings.MAX_IMAGE_UPLOAD_MB} MB or smaller.")
        if image.content_type not in settings.ALLOWED_IMAGE_TYPES:
            raise serializers.ValidationError("Upload a JPG, PNG or WEBP image.")
        try:
            image.seek(0)
            with Image.open(image) as opened:
                if opened.format not in ("JPEG", "PNG", "WEBP"):
                    raise serializers.ValidationError("Upload a JPG, PNG or WEBP image.")
                if opened.width > 6000 or opened.height > 6000:
                    raise serializers.ValidationError("Image dimensions must be 6000 × 6000 pixels or smaller.")
                opened.verify()
            image.seek(0)
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
            raise serializers.ValidationError("The uploaded file is not a valid image.")
        return image


def _parse_json(text):
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.IGNORECASE)
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end <= start:
        raise ValueError("The vision provider returned an unreadable response.")
    return json.loads(text[start:end + 1])



def analyze_food_image(image):
    """Identify visible foods using Gemini Vision without inventing nutrition facts."""
    if settings.AI_PROVIDER != "gemini":
        raise RuntimeError(
            "The configured AI provider is not supported for image scanning."
        )

    if not settings.GEMINI_API_KEY:
        raise RuntimeError(
            "Food scanning is not configured yet. "
            "Add GEMINI_API_KEY to backend/.env."
        )

    from google import genai
    from google.genai import types

    image.seek(0)
    raw = image.read()

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    prompt = (
        "Identify the distinct foods visibly present. Estimate portion size in grams "
        "only when a reasonable visual estimate is possible; mark it as an estimate. "
        "Return JSON with this exact shape: "
        '{"items":[{"name":"food name","confidence":0.0,"portion_g":0,'
        '"portion_is_estimate":true,"description":"short visual description"}],'
        '"meal_description":"one short sentence","caveats":["uncertainty or empty"]}. '
        "Confidence must be between 0 and 1. Portion_g must be a number from 0 to 5000; "
        "use 0 if it cannot be estimated. Return an empty items array if no food is identifiable. "
        "Do not return calories or macronutrients."
    )

    response = client.models.generate_content(
        model=settings.GEMINI_VISION_MODEL,
        contents=[
            types.Part.from_bytes(
                data=raw,
                mime_type=image.content_type,
            ),
            types.Part.from_text(text=prompt),
        ],
        config=types.GenerateContentConfig(
            system_instruction=(
                "You identify visible foods from meal photographs. Be conservative: "
                "do not invent hidden ingredients, brands, exact weights, or nutrition facts. "
                "If uncertain, say so. Return only valid JSON."
            ),
            response_mime_type="application/json",
            temperature=0,
            max_output_tokens=900,
        ),
    )

    payload = _parse_json(response.text or "")

    items = payload.get("items", [])
    if not isinstance(items, list):
        raise ValueError("The vision provider returned an invalid food list.")

    cleaned = []

    for item in items[:12]:
        if not isinstance(item, dict) or not isinstance(item.get("name"), str) or not item["name"].strip():
            continue

        try:
            confidence = max(0.0, min(1.0, float(item.get("confidence", 0))))
            portion = max(0.0, min(5000.0, float(item.get("portion_g", 0))))
        except (TypeError, ValueError):
            confidence, portion = 0.0, 0.0

        cleaned.append({
            "name": item["name"].strip()[:120],
            "confidence": round(confidence, 2),
            "portion_g": round(portion, 1),
            "portion_is_estimate": bool(item.get("portion_is_estimate", True)),
            "description": str(item.get("description", ""))[:240],
        })

    return {
        "items": cleaned,
        "meal_description": str(payload.get("meal_description", ""))[:500],
        "caveats": [
            str(value)[:240] for value in payload.get("caveats", [])[:5]
        ] if isinstance(payload.get("caveats", []), list) else [],
        "disclaimer": (
            "Image recognition and portion sizes are estimates. Confirm foods and "
            "quantities before logging; nutrition values are not calculated in this scan."
        ),
    }

class FoodScanView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [ScanThrottle]

    def post(self, request):
        serializer = FoodImageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            result = analyze_food_image(serializer.validated_data["image"])
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=503)
        except Exception:
            # Provider exceptions may contain request metadata; never expose them to clients.
            return Response({"detail": "The food scan could not be completed. Check the AI provider configuration and try again."}, status=502)
        return Response(result)
