"""
Daily calorie and macro targets from a user's profile.

Everything here is a general ESTIMATE, not medical advice. The method:
  1. BMR (resting energy) with the Mifflin-St Jeor equation.
  2. x an activity multiplier = TDEE (what you burn in a day).
  3. +/- a goal adjustment, with safety limits (see calculate_targets).
  4. Protein from body weight, fat as a share of calories, carbs fill the rest.
"""
from dataclasses import dataclass
from math import floor

ACTIVITY_MULTIPLIERS = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9,
}
# Mifflin-St Jeor constant by gender. "other" uses the midpoint of the two equations.
GENDER_CONSTANT = {"male": 5, "female": -161, "other": -78}
# Commonly used lowest calorie targets without medical supervision.
MIN_CALORIES = {"male": 1500, "female": 1200, "other": 1350}
# Grams of protein per kg of reference body weight.
PROTEIN_G_PER_KG = {
    "lose_weight": 1.6, "maintain_weight": 1.2, "gain_weight": 1.4, "build_muscle": 1.8, "improve_health": 1.2,
}
# Share of calories from fat. Carbohydrate gets whatever remains.
FAT_SHARE = {
    "lose_weight": 0.25, "maintain_weight": 0.30, "gain_weight": 0.30, "build_muscle": 0.25, "improve_health": 0.30,
}
UNDERWEIGHT_BMI = 18.5

NOTE_TEXT = {
    "minor": (
        "For people under 18, BiteWise sets calories at maintenance level with no deficit or surplus. "
        "Growing bodies have different needs, so please check these targets with a doctor or dietitian."
    ),
    "underweight_no_deficit": (
        "Your current BMI is below 18.5, so no calorie deficit is applied. "
        "Please talk to a doctor or dietitian before trying to lose weight."
    ),
    "min_calories_applied": "Your target was raised to the commonly used minimum for your gender so it does not get too low.",
    "maintenance_below_minimum": (
        "Your estimated maintenance calories are already at or below the usual minimum, so no deficit is applied. "
        "A doctor or dietitian can advise on safe options."
    ),
    "target_underweight": (
        "Your target weight is in the underweight range (BMI under 18.5). "
        "Please discuss this goal with a doctor or dietitian."
    ),
}


def half_up(x: float) -> int:
    """Round .5 upwards (Python's round() rounds .5 to the nearest even number)."""
    return int(floor(x + 0.5))


def bmi(weight_kg: float, height_cm: float) -> float:
    return weight_kg / ((height_cm / 100) ** 2)


@dataclass(frozen=True)
class Targets:
    bmr_kcal: int
    activity_multiplier: float
    tdee_kcal: int
    adjustment_kcal: int  # calorie_target - tdee_kcal, so the numbers shown always add up
    calorie_target: int
    protein_g: int
    carbs_g: int
    fat_g: int
    fiber_g: int
    water_ml: int
    notes: tuple  # tuple of {"code", "message"}


def calculate_targets(*, age, gender, height_cm, weight_kg, target_weight_kg, activity_level, fitness_goal) -> Targets:
    weight, height, target_weight = float(weight_kg), float(height_cm), float(target_weight_kg)
    codes = []

    bmr = 10 * weight + 6.25 * height - 5 * age + GENDER_CONSTANT[gender]
    multiplier = ACTIVITY_MULTIPLIERS[activity_level]
    tdee = bmr * multiplier

    # --- goal adjustment (kcal per day)
    if fitness_goal == "lose_weight":
        adjustment = -min(500, 0.20 * tdee)  # about 0.45 kg a week, never more than 20% of TDEE
    elif fitness_goal == "gain_weight":
        adjustment = 300
    elif fitness_goal == "build_muscle":
        adjustment = 250
    else:
        adjustment = 0

    # --- safety rules
    if age < 18:
        adjustment = 0
        codes.append("minor")
    elif fitness_goal == "lose_weight" and bmi(weight, height) < UNDERWEIGHT_BMI:
        adjustment = 0
        codes.append("underweight_no_deficit")

    calories = tdee + adjustment
    if adjustment < 0:
        minimum = MIN_CALORIES[gender]
        if calories < minimum:
            if tdee <= minimum:
                calories = tdee
                codes.append("maintenance_below_minimum")
            else:
                calories = minimum
                codes.append("min_calories_applied")

    if bmi(target_weight, height) < UNDERWEIGHT_BMI:
        codes.append("target_underweight")

    calorie_target = half_up(calories / 10) * 10  # tidy to the nearest 10 kcal
    tdee_kcal = half_up(tdee)

    # --- macros
    # Protein uses the lower of current weight and the weight at BMI 25, so a larger body
    # does not produce an unrealistically high protein number.
    reference_weight = min(weight, 25 * (height / 100) ** 2)
    protein = min(PROTEIN_G_PER_KG[fitness_goal] * reference_weight, 0.35 * calorie_target / 4)
    protein_g = half_up(protein)
    fat_g = half_up(FAT_SHARE[fitness_goal] * calorie_target / 9)
    carbs_g = max(half_up((calorie_target - 4 * protein_g - 9 * fat_g) / 4), 0)
    fiber_g = min(max(half_up(14 * calorie_target / 1000), 20), 40)  # 14 g per 1000 kcal, kept in a sensible range
    water_ml = min(max(half_up(30 * weight / 50) * 50, 1500), 3500)  # about 30 ml per kg

    return Targets(
        bmr_kcal=half_up(bmr),
        activity_multiplier=multiplier,
        tdee_kcal=tdee_kcal,
        adjustment_kcal=calorie_target - tdee_kcal,
        calorie_target=calorie_target,
        protein_g=protein_g,
        carbs_g=carbs_g,
        fat_g=fat_g,
        fiber_g=fiber_g,
        water_ml=water_ml,
        notes=tuple({"code": c, "message": NOTE_TEXT[c]} for c in codes),
    )
