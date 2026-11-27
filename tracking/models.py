from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


class WaterIntake(models.Model):
    """One glass/bottle of water. Daily total = sum of a user's rows for that date."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="water_intakes")
    date = models.DateField(default=timezone.localdate)
    amount_ml = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5000)])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        indexes = [models.Index(fields=["user", "date"])]
        constraints = [models.CheckConstraint(name="water_amount_range", condition=Q(amount_ml__gte=1, amount_ml__lte=5000))]

    def __str__(self):
        return f"{self.user} {self.date} {self.amount_ml} ml"


class WeightHistory(models.Model):
    """One weigh-in per user per day."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="weight_history")
    date = models.DateField(default=timezone.localdate)
    weight_kg = models.DecimalField(max_digits=4, decimal_places=1, validators=[MinValueValidator(25), MaxValueValidator(400)])
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date"]
        verbose_name_plural = "weight history"
        constraints = [
            models.UniqueConstraint(fields=["user", "date"], name="one_weight_per_user_per_day"),
            models.CheckConstraint(name="weight_history_range", condition=Q(weight_kg__gte=25, weight_kg__lte=400)),
        ]

    def __str__(self):
        return f"{self.user} {self.date} {self.weight_kg} kg"
