from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from django.db import transaction
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from foods.models import Food
from .models import FoodAnalysisReview


class ReviewItemSerializer(serializers.Serializer):
    food_id = serializers.IntegerField(min_value=1)
    ai_name = serializers.CharField(max_length=160, allow_blank=True, required=False)
    quantity_g = serializers.DecimalField(max_digits=7, decimal_places=1, min_value=Decimal("0.1"), max_value=Decimal("10000"))
    confidence = serializers.FloatField(min_value=0, max_value=1, required=False, default=0)


class FoodAnalysisReviewSerializer(serializers.Serializer):
    meal_description = serializers.CharField(max_length=500, allow_blank=True, required=False)
    items = ReviewItemSerializer(many=True, allow_empty=False, max_length=30)

    def create_review(self, user):
        snapshots = []
        totals = {"calories_kcal": Decimal("0"), "protein_g": Decimal("0"), "carbohydrates_g": Decimal("0"), "fat_g": Decimal("0"), "fiber_g": Decimal("0")}
        for item in self.validated_data["items"]:
            try:
                food = Food.objects.get(pk=item["food_id"], is_active=True)
            except Food.DoesNotExist:
                raise serializers.ValidationError({"items": f"Food ID {item['food_id']} is unavailable. Search the catalog again."})
            factor = item["quantity_g"] / Decimal("100")
            nutrition = {}
            for field in totals:
                source_field = "calories_kcal" if field == "calories_kcal" else field
                value = (getattr(food, source_field) * factor).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                nutrition[field] = value
                totals[field] += value
            snapshots.append({
                "food_id": food.pk,
                "food_name": food.name,
                "ai_name": item.get("ai_name", ""),
                "quantity_g": str(item["quantity_g"]),
                "confidence": item.get("confidence", 0),
                "source": food.source,
                **{key: str(value) for key, value in nutrition.items()},
            })
        rounded_totals = {key: str(value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)) for key, value in totals.items()}
        return FoodAnalysisReview.objects.create(
            user=user,
            meal_description=self.validated_data.get("meal_description", ""),
            items=snapshots,
            totals=rounded_totals,
        )


class FoodAnalysisReviewView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = FoodAnalysisReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            review = serializer.create_review(request.user)
        return Response({
            "id": review.pk,
            "meal_description": review.meal_description,
            "items": review.items,
            "totals": review.totals,
            "created_at": review.created_at,
            "status": "confirmed",
            "diary_saved": False,
        }, status=status.HTTP_201_CREATED)
