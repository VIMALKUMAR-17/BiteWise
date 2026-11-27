from decimal import Decimal

from django.utils import timezone

from tracking.models import WeightHistory

from .models import NutritionGoals, UserProfile
from .nutrition import calculate_targets


def sync_goals(profile: UserProfile):
    """Recalculate and store targets. Returns None until onboarding is complete."""
    if not profile.is_complete:
        return None
    t = calculate_targets(
        age=profile.age, gender=profile.gender, height_cm=profile.height_cm, weight_kg=profile.current_weight_kg,
        target_weight_kg=profile.target_weight_kg, activity_level=profile.activity_level, fitness_goal=profile.fitness_goal,
    )
    goals, _ = NutritionGoals.objects.update_or_create(
        user=profile.user,
        defaults=dict(
            bmr_kcal=t.bmr_kcal, activity_multiplier=t.activity_multiplier, tdee_kcal=t.tdee_kcal,
            adjustment_kcal=t.adjustment_kcal, calorie_target=t.calorie_target, protein_g=t.protein_g,
            carbs_g=t.carbs_g, fat_g=t.fat_g, fiber_g=t.fiber_g, water_ml=t.water_ml, notes=list(t.notes),
        ),
    )
    return goals


def record_weight(profile: UserProfile):
    """Add today's weigh-in when the profile weight differs from the latest one on record."""
    if profile.current_weight_kg is None:
        return
    weight = Decimal(str(profile.current_weight_kg)).quantize(Decimal("0.1"))
    latest = WeightHistory.objects.filter(user=profile.user).order_by("-date").first()
    if latest is None or latest.weight_kg != weight:
        WeightHistory.objects.update_or_create(user=profile.user, date=timezone.localdate(), defaults={"weight_kg": weight})


def goals_for(user):
    """The user's goals, calculating them on first use (covers accounts made before goals existed)."""
    goals = NutritionGoals.objects.filter(user=user).first()
    if goals is None:
        profile = UserProfile.objects.filter(user=user).first()
        if profile:
            goals = sync_goals(profile)
    return goals
