from django.utils import timezone
from rest_framework import serializers

from .models import WaterIntake, WeightHistory


class WaterIntakeSerializer(serializers.ModelSerializer):
    class Meta:
        model = WaterIntake
        fields = ("id", "date", "amount_ml", "created_at")
        read_only_fields = ("id", "created_at")

    def validate_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError("Water intake date cannot be in the future.")
        return value


class WeightHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = WeightHistory
        fields = ("id", "date", "weight_kg", "created_at", "updated_at")
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError("Weigh-in date cannot be in the future.")
        return value
