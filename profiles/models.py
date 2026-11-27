from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q

MIN_AGE, MAX_AGE = 13, 120
MIN_HEIGHT_CM, MAX_HEIGHT_CM = 100, 250
MIN_WEIGHT_KG, MAX_WEIGHT_KG = 25, 400


class UserProfile(models.Model):
    """Body details and goals. One per user; created empty at registration and
    filled in during onboarding. All values are metric."""

    class Gender(models.TextChoices):
        MALE = "male", "Male"
        FEMALE = "female", "Female"
        OTHER = "other", "Other or prefer not to say"

    class ActivityLevel(models.TextChoices):
        SEDENTARY = "sedentary", "Sedentary"
        LIGHT = "light", "Lightly active"
        MODERATE = "moderate", "Moderately active"
        ACTIVE = "active", "Very active"
        VERY_ACTIVE = "very_active", "Extremely active"

    class FitnessGoal(models.TextChoices):
        LOSE_WEIGHT = "lose_weight", "Lose weight"
        MAINTAIN_WEIGHT = "maintain_weight", "Maintain weight"
        GAIN_WEIGHT = "gain_weight", "Gain weight"
        BUILD_MUSCLE = "build_muscle", "Build muscle"
        IMPROVE_HEALTH = "improve_health", "Improve overall health"

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    age = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=[MinValueValidator(MIN_AGE), MaxValueValidator(MAX_AGE)]
    )
    gender = models.CharField(max_length=10, choices=Gender.choices, blank=True)
    height_cm = models.DecimalField(
        max_digits=4, decimal_places=1, null=True, blank=True,
        validators=[MinValueValidator(MIN_HEIGHT_CM), MaxValueValidator(MAX_HEIGHT_CM)],
    )
    current_weight_kg = models.DecimalField(
        max_digits=4, decimal_places=1, null=True, blank=True,
        validators=[MinValueValidator(MIN_WEIGHT_KG), MaxValueValidator(MAX_WEIGHT_KG)],
    )
    target_weight_kg = models.DecimalField(
        max_digits=4, decimal_places=1, null=True, blank=True,
        validators=[MinValueValidator(MIN_WEIGHT_KG), MaxValueValidator(MAX_WEIGHT_KG)],
    )
    activity_level = models.CharField(max_length=12, choices=ActivityLevel.choices, blank=True)
    fitness_goal = models.CharField(max_length=16, choices=FitnessGoal.choices, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        # The same limits are enforced by the database itself, not just by the API.
        constraints = [
            models.CheckConstraint(
                name="profile_age_range",
                condition=Q(age__isnull=True) | Q(age__gte=MIN_AGE, age__lte=MAX_AGE),
            ),
            models.CheckConstraint(
                name="profile_height_range",
                condition=Q(height_cm__isnull=True) | Q(height_cm__gte=MIN_HEIGHT_CM, height_cm__lte=MAX_HEIGHT_CM),
            ),
            models.CheckConstraint(
                name="profile_current_weight_range",
                condition=Q(current_weight_kg__isnull=True)
                | Q(current_weight_kg__gte=MIN_WEIGHT_KG, current_weight_kg__lte=MAX_WEIGHT_KG),
            ),
            models.CheckConstraint(
                name="profile_target_weight_range",
                condition=Q(target_weight_kg__isnull=True)
                | Q(target_weight_kg__gte=MIN_WEIGHT_KG, target_weight_kg__lte=MAX_WEIGHT_KG),
            ),
        ]

    REQUIRED_FIELDS = (
        "age", "gender", "height_cm", "current_weight_kg", "target_weight_kg", "activity_level", "fitness_goal",
    )

    @property
    def is_complete(self) -> bool:
        """True once onboarding has collected every required field."""
        return all(getattr(self, f) not in (None, "") for f in self.REQUIRED_FIELDS)

    def __str__(self):
        return f"Profile of {self.user}"


class NutritionGoals(models.Model):
    """Daily targets calculated from the profile (see profiles/nutrition.py).
    Kept in sync automatically whenever the profile is saved."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="nutrition_goals")
    bmr_kcal = models.PositiveIntegerField()
    activity_multiplier = models.DecimalField(max_digits=4, decimal_places=3)
    tdee_kcal = models.PositiveIntegerField()
    adjustment_kcal = models.IntegerField()
    calorie_target = models.PositiveIntegerField()
    protein_g = models.PositiveIntegerField()
    carbs_g = models.PositiveIntegerField()
    fat_g = models.PositiveIntegerField()
    fiber_g = models.PositiveIntegerField()
    water_ml = models.PositiveIntegerField()
    notes = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "nutrition goals"
        constraints = [
            models.CheckConstraint(name="goals_calories_range", condition=Q(calorie_target__gte=500, calorie_target__lte=10000)),
        ]

    def __str__(self):
        return f"Goals of {self.user}: {self.calorie_target} kcal"
