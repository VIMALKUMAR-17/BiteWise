from django.db import transaction
from rest_framework import serializers

from .models import NutritionGoals, UserProfile

WEIGHT_GOAL_MESSAGES = {
    UserProfile.FitnessGoal.LOSE_WEIGHT: ("target_weight_kg", "lower", "For a weight-loss goal, the target weight must not be above your current weight."),
    UserProfile.FitnessGoal.GAIN_WEIGHT: ("target_weight_kg", "higher", "For a weight-gain goal, the target weight must not be below your current weight."),
}


class ProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", max_length=150, required=False)
    email = serializers.EmailField(source="user.email", read_only=True)
    is_complete = serializers.BooleanField(read_only=True)

    class Meta:
        model = UserProfile
        fields = (
            "full_name", "email", "age", "gender", "height_cm", "current_weight_kg",
            "target_weight_kg", "activity_level", "fitness_goal", "is_complete", "updated_at",
        )
        read_only_fields = ("updated_at",)
        # On a full update (PUT) every profile field must be supplied and real.
        extra_kwargs = {
            "age": {"required": True, "allow_null": False},
            "gender": {"required": True, "allow_blank": False},
            "height_cm": {"required": True, "allow_null": False},
            "current_weight_kg": {"required": True, "allow_null": False},
            "target_weight_kg": {"required": True, "allow_null": False},
            "activity_level": {"required": True, "allow_blank": False},
            "fitness_goal": {"required": True, "allow_blank": False},
        }

    def validate_full_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Name cannot be empty.")
        return value

    def validate(self, attrs):
        # Merge incoming values with stored ones so PATCH is checked too.
        def current(field):
            if field in attrs:
                return attrs[field]
            return getattr(self.instance, field, None) if self.instance else None

        goal, now, target = current("fitness_goal"), current("current_weight_kg"), current("target_weight_kg")
        if goal in WEIGHT_GOAL_MESSAGES and now is not None and target is not None:
            field, direction, message = WEIGHT_GOAL_MESSAGES[goal]
            if (direction == "lower" and target > now) or (direction == "higher" and target < now):
                raise serializers.ValidationError({field: message})
        return attrs

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", {})
        with transaction.atomic():  # profile, goals and weight history are saved together or not at all
            for field, value in validated_data.items():
                setattr(instance, field, value)
            instance.save()  # a signal refreshes NutritionGoals and WeightHistory
            if "full_name" in user_data:
                instance.user.full_name = user_data["full_name"]
                instance.user.save(update_fields=["full_name", "updated_at"])
        return instance


class GoalsSerializer(serializers.ModelSerializer):
    macro_percent = serializers.SerializerMethodField()

    class Meta:
        model = NutritionGoals
        fields = (
            "calorie_target", "protein_g", "carbs_g", "fat_g", "fiber_g", "water_ml",
            "bmr_kcal", "activity_multiplier", "tdee_kcal", "adjustment_kcal", "notes", "macro_percent", "updated_at",
        )
        read_only_fields = fields

    def get_macro_percent(self, obj):
        total = obj.protein_g * 4 + obj.carbs_g * 4 + obj.fat_g * 9
        if not total:
            return {"protein": 0, "carbs": 0, "fat": 0}
        return {
            "protein": round(obj.protein_g * 4 * 100 / total),
            "carbs": round(obj.carbs_g * 4 * 100 / total),
            "fat": round(obj.fat_g * 9 * 100 / total),
        }
