"""Phase 10: authenticated, user-scoped Claude nutrition assistant."""
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from meals.models import Meal, MealEntry
from profiles.models import NutritionGoals, UserProfile

from .models import AssistantConversation, AssistantMessage


class AssistantChatThrottle(UserRateThrottle):
    scope = "assistant_chat"


class ChatRequestSerializer(serializers.Serializer):
    message = serializers.CharField(min_length=1, max_length=2000, trim_whitespace=True)
    conversation_id = serializers.IntegerField(required=False, min_value=1)

    def validate_message(self, value):
        if not value.strip():
            raise serializers.ValidationError("Enter a message before sending.")
        return value.strip()


def build_user_context(user):
    """Build a compact context from only the authenticated user's own records."""
    context = {"profile": None, "daily_targets": None, "recent_food_diary": []}
    try:
        profile = UserProfile.objects.get(user=user)
        context["profile"] = {
            "age": profile.age,
            "fitness_goal": profile.get_fitness_goal_display() if profile.fitness_goal else None,
            "activity_level": profile.get_activity_level_display() if profile.activity_level else None,
            "height_cm": float(profile.height_cm) if profile.height_cm is not None else None,
            "current_weight_kg": float(profile.current_weight_kg) if profile.current_weight_kg is not None else None,
            "target_weight_kg": float(profile.target_weight_kg) if profile.target_weight_kg is not None else None,
        }
    except UserProfile.DoesNotExist:
        pass

    try:
        goals = NutritionGoals.objects.get(user=user)
        context["daily_targets"] = {
            "calories_kcal": goals.calorie_target,
            "protein_g": goals.protein_g,
            "carbohydrates_g": goals.carbs_g,
            "fat_g": goals.fat_g,
            "fiber_g": goals.fiber_g,
            "water_ml": goals.water_ml,
        }
    except NutritionGoals.DoesNotExist:
        pass

    today = timezone.localdate()
    start = today - timedelta(days=6)
    entries = (
        MealEntry.objects.filter(meal__user=user, meal__date__range=(start, today))
        .select_related("meal")
        .order_by("-meal__date", "-meal__created_at")[:40]
    )
    context["recent_food_diary"] = [
        {
            "date": entry.meal.date.isoformat(),
            "meal_type": entry.meal.meal_type,
            "food": entry.food_name,
            "quantity_g": float(entry.quantity_g),
            "calories_kcal": float(entry.calories),
            "protein_g": float(entry.protein_g),
            "carbohydrates_g": float(entry.carbs_g),
            "fat_g": float(entry.fat_g),
        }
        for entry in entries
    ]
    return context




def generate_assistant_reply(user, history, message):
    """Generate a nutrition assistant reply using the selected AI provider."""
    import json

    provider = settings.AI_PROVIDER.strip().lower()

    if provider == "gemini":
        if not settings.GEMINI_API_KEY:
            raise RuntimeError(
                "Gemini is not configured. Check GEMINI_API_KEY in Render."
            )

    elif provider == "groq":
        if not settings.GROQ_API_KEY:
            raise RuntimeError(
                "Groq is not configured. Check GROQ_API_KEY in Render."
            )

    else:
        raise RuntimeError(
            "Unsupported AI provider. Choose gemini or groq."
        )

    context = build_user_context(user)

    system = (
        "You are BiteWise, a supportive general nutrition and food-habit assistant. "
        "Use the supplied BiteWise profile, goals and diary only as context; do not assume missing data. "
        "Be practical, concise, culturally inclusive, and explain uncertainty. Never invent nutrient values; "
        "when exact values are needed, ask the user to check a verified food label or BiteWise food catalog. "
        "Do not diagnose, prescribe, recommend supplements or medication, or claim to treat disease. "
        "Do not provide extreme calorie restriction, fasting, purging, or rapid weight-loss instructions. "
        "For medical conditions, pregnancy, eating-disorder concerns, symptoms, or medication interactions, "
        "recommend speaking with a qualified doctor or registered dietitian. For emergencies, advise local emergency care. "
        "If the profile indicates the user is under 18, avoid weight-loss calorie targets and direct them to a parent/guardian "
        "and qualified healthcare professional for individual nutrition advice. "
        "Daily targets are estimates, not medical advice. Clearly distinguish general guidance from personal medical advice.\n\n"
        "Authenticated user's BiteWise context (JSON):\n"
        + json.dumps(context, ensure_ascii=False)
    )

    if provider == "groq":
        from groq import Groq

        messages = [
            {
                "role": "system",
                "content": system,
            }
        ]

        for item in history:
            role = (
                "assistant"
                if item["role"] == "assistant"
                else "user"
            )

            messages.append({
                "role": role,
                "content": item["content"],
            })

        messages.append({
            "role": "user",
            "content": message,
        })

        client = Groq(
            api_key=settings.GROQ_API_KEY,
            timeout=60.0,
            max_retries=0,
        )

        response = client.chat.completions.create(
            model=settings.GROQ_ASSISTANT_MODEL,
            messages=messages,
            temperature=0.3,
            max_completion_tokens=900,
        )

        answer = (
            response.choices[0].message.content or ""
        ).strip()

    else:
        from google import genai
        from google.genai import types

        contents = []

        for item in history:
            role = (
                "model"
                if item["role"] == "assistant"
                else "user"
            )

            contents.append(
                types.Content(
                    role=role,
                    parts=[
                        types.Part.from_text(text=item["content"])
                    ],
                )
            )

        contents.append(
            types.Content(
                role="user",
                parts=[
                    types.Part.from_text(text=message)
                ],
            )
        )

        with genai.Client(
            api_key=settings.GEMINI_API_KEY
        ) as client:
            response = client.models.generate_content(
                model=settings.GEMINI_ASSISTANT_MODEL,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system,
                    max_output_tokens=900,
                    temperature=0.3,
                ),
            )

        answer = (response.text or "").strip()

    if not answer:
        raise RuntimeError(
            "The assistant returned an empty response."
        )

    return answer[:12000]




class AssistantChatView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [AssistantChatThrottle]

    def post(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = serializer.validated_data["message"]
        conversation_id = serializer.validated_data.get("conversation_id")

        conversation = None
        if conversation_id:
            conversation = AssistantConversation.objects.filter(pk=conversation_id, user=request.user).first()
            if conversation is None:
                return Response({"detail": "Conversation not found."}, status=404)
            prior = list(conversation.messages.order_by("-created_at").values("role", "content")[:12])
            prior.reverse()
            history = [{"role": item["role"], "content": item["content"]} for item in prior]
        else:
            history = []

        try:
            answer = generate_assistant_reply(request.user, history, message)
        except RuntimeError as exc:
            return Response({"detail": str(exc)}, status=503)
        except Exception:
            return Response({"detail": "The nutrition assistant is temporarily unavailable. Please try again."}, status=502)

        with transaction.atomic():
            if conversation is None:
                conversation = AssistantConversation.objects.create(user=request.user, title=message[:80])
            user_message = AssistantMessage.objects.create(conversation=conversation, role="user", content=message)
            assistant_message = AssistantMessage.objects.create(conversation=conversation, role="assistant", content=answer)
            conversation.updated_at = timezone.now()
            conversation.save(update_fields=["updated_at"])

        return Response({
            "conversation_id": conversation.pk,
            "title": conversation.title,
            "user_message": {"id": user_message.pk, "role": user_message.role, "content": user_message.content, "created_at": user_message.created_at},
            "assistant_message": {"id": assistant_message.pk, "role": assistant_message.role, "content": assistant_message.content, "created_at": assistant_message.created_at},
        }, status=201)


class ConversationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        conversations = AssistantConversation.objects.filter(user=request.user).order_by("-updated_at")[:50]
        return Response([{
            "id": item.pk,
            "title": item.title,
            "updated_at": item.updated_at,
            "message_count": item.messages.count(),
        } for item in conversations])


class ConversationDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        conversation = AssistantConversation.objects.filter(pk=pk, user=request.user).first()
        if conversation is None:
            return Response({"detail": "Conversation not found."}, status=404)
        return Response({
            "id": conversation.pk,
            "title": conversation.title,
            "messages": list(conversation.messages.order_by("created_at").values("id", "role", "content", "created_at")),
        })

    def delete(self, request, pk):
        deleted, _ = AssistantConversation.objects.filter(pk=pk, user=request.user).delete()
        if not deleted:
            return Response({"detail": "Conversation not found."}, status=404)
        return Response(status=204)
