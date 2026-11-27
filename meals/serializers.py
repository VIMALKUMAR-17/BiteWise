from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from rest_framework import serializers

from foods.models import Food
from .models import Meal, MealEntry


class MealEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = MealEntry
        fields = ("id", "food_name", "quantity_g", "calories", "protein_g", "carbs_g", "fat_g", "fiber_g", "sugar_g", "sodium_mg", "source", "is_estimate")
        read_only_fields = fields


class MealSerializer(serializers.ModelSerializer):
    entries = MealEntrySerializer(many=True, read_only=True)
    totals = serializers.SerializerMethodField()

    class Meta:
        model = Meal
        fields = ("id", "meal_type", "date", "eaten_at", "created_at", "updated_at", "entries", "totals")
        read_only_fields = ("id", "created_at", "updated_at", "entries", "totals")

    def get_totals(self, meal):
        from django.db.models import Sum
        values = meal.entries.aggregate(**{field: Sum(field) for field in ("calories", "protein_g", "carbs_g", "fat_g", "fiber_g")})
        return {key: float(value or 0) for key, value in values.items()}


class MealEntryInputSerializer(serializers.Serializer):
    food_id = serializers.IntegerField(min_value=1)
    quantity_g = serializers.DecimalField(max_digits=7, decimal_places=1, min_value=Decimal("0.1"), max_value=Decimal("10000"))


class MealCreateSerializer(serializers.Serializer):
    meal_type = serializers.ChoiceField(choices=Meal.MealType.choices)
    date = serializers.DateField(required=False)
    eaten_at = serializers.TimeField(required=False, allow_null=True)
    items = MealEntryInputSerializer(many=True, allow_empty=False, max_length=30)

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop("items")
        meal = Meal.objects.create(user=self.context["request"].user, **validated_data)
        for item in items:
            food = Food.objects.filter(pk=item["food_id"], is_active=True).first()
            if not food:
                raise serializers.ValidationError({"items": f"Food ID {item['food_id']} is unavailable. Search the catalog again."})
            factor = item["quantity_g"] / Decimal("100")
            scale = lambda value: (value * factor).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)
            MealEntry.objects.create(
                meal=meal, food_name=food.name, quantity_g=item["quantity_g"],
                calories=scale(food.calories_kcal), protein_g=scale(food.protein_g),
                carbs_g=scale(food.carbohydrates_g), fat_g=scale(food.fat_g),
                fiber_g=scale(food.fiber_g), source=MealEntry.Source.INDIAN_DB if food.source.lower().startswith("indian") else MealEntry.Source.MANUAL,
                is_estimate=True,
            )
        return meal
