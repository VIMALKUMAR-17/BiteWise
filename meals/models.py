from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone

NUTRIENTS = ("calories", "protein_g", "carbs_g", "fat_g", "fiber_g", "sugar_g", "sodium_mg")


class Meal(models.Model):
    """A meal on one date, made of food entries."""

    class MealType(models.TextChoices):
        BREAKFAST = "breakfast", "Breakfast"
        LUNCH = "lunch", "Lunch"
        DINNER = "dinner", "Dinner"
        SNACK = "snack", "Snacks"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="meals")
    meal_type = models.CharField(max_length=10, choices=MealType.choices)
    date = models.DateField(default=timezone.localdate)
    eaten_at = models.TimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        indexes = [models.Index(fields=["user", "date"])]

    def __str__(self):
        return f"{self.user} {self.date} {self.meal_type}"


class MealEntry(models.Model):
    """One food in a meal. Nutrition is stored as a snapshot of the amounts the user
    confirmed, so later edits to a food database never silently change past days."""

    class Source(models.TextChoices):
        USDA = "usda", "USDA FoodData Central"
        INDIAN_DB = "indian_db", "Indian food database"
        AI_ESTIMATE = "ai_estimate", "AI estimate"
        MANUAL = "manual", "Entered manually"

    meal = models.ForeignKey(Meal, on_delete=models.CASCADE, related_name="entries")
    food_name = models.CharField(max_length=200)
    quantity_g = models.DecimalField(max_digits=7, decimal_places=1, validators=[MinValueValidator(0.1)])
    calories = models.DecimalField(max_digits=7, decimal_places=1, default=0)
    protein_g = models.DecimalField(max_digits=6, decimal_places=1, default=0)
    carbs_g = models.DecimalField(max_digits=6, decimal_places=1, default=0)
    fat_g = models.DecimalField(max_digits=6, decimal_places=1, default=0)
    fiber_g = models.DecimalField(max_digits=6, decimal_places=1, default=0)
    sugar_g = models.DecimalField(max_digits=6, decimal_places=1, default=0)
    sodium_mg = models.DecimalField(max_digits=7, decimal_places=1, default=0)
    source = models.CharField(max_length=12, choices=Source.choices, default=Source.MANUAL)
    is_estimate = models.BooleanField(default=True, help_text="True when the quantity or values are approximate.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]
        verbose_name_plural = "meal entries"
        constraints = [
            models.CheckConstraint(name="entry_quantity_positive", condition=Q(quantity_g__gt=0)),
            models.CheckConstraint(
                name="entry_nutrients_not_negative",
                condition=Q(calories__gte=0, protein_g__gte=0, carbs_g__gte=0, fat_g__gte=0, fiber_g__gte=0, sugar_g__gte=0, sodium_mg__gte=0),
            ),
        ]

    def __str__(self):
        return f"{self.food_name} ({self.quantity_g} g)"
