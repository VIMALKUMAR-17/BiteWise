from decimal import Decimal, ROUND_HALF_UP
from rest_framework import serializers
from .models import Food


class FoodSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = Food
        fields = [
            "id", "name", "category", "category_label", "brand", "description",
            "serving_size_g", "calories_kcal", "protein_g", "carbohydrates_g",
            "fat_g", "fiber_g", "source",
        ]


class NutritionCalculationSerializer(serializers.Serializer):
    quantity_g = serializers.DecimalField(max_digits=8, decimal_places=2, min_value=Decimal("0.01"), max_value=Decimal("10000"))

    def calculate(self, food):
        quantity = self.validated_data["quantity_g"]
        factor = quantity / Decimal("100")
        keys = ("calories_kcal", "protein_g", "carbohydrates_g", "fat_g", "fiber_g")
        result = {key: float((getattr(food, key) * factor).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)) for key in keys}
        result["quantity_g"] = float(quantity)
        result["food_id"] = food.id
        result["food_name"] = food.name
        return result


class USDAFoodSearchQuerySerializer(serializers.Serializer):
    q = serializers.CharField(max_length=200, trim_whitespace=True)
    page_size = serializers.IntegerField(required=False, default=6)

    def validate_q(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Enter a search query.")
        return cleaned

    def validate_page_size(self, value):
        return max(1, min(value, 25))


class USDAFoodImportSerializer(serializers.Serializer):
    source_id = serializers.CharField(max_length=20, trim_whitespace=True)

    def validate_source_id(self, value):
        cleaned = str(value).strip()
        if not cleaned.isdigit() or int(cleaned) <= 0:
            raise serializers.ValidationError(
                "Enter a valid numeric USDA FDC source_id."
            )
        return str(int(cleaned))
