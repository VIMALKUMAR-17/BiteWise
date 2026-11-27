"""Calculator tests. Expected values are worked out by hand (see comments), not copied from the code."""
from itertools import product

from django.test import SimpleTestCase

from .nutrition import ACTIVITY_MULTIPLIERS, calculate_targets, half_up

BASE = dict(age=29, gender="female", height_cm=162.5, weight_kg=68.4, target_weight_kg=62,
            activity_level="moderate", fitness_goal="lose_weight")


def calc(**over):
    return calculate_targets(**{**BASE, **over})


def codes(t):
    return {n["code"] for n in t.notes}


class CalculatorTests(SimpleTestCase):
    def test_weight_loss_example_worked_by_hand(self):
        # BMR = 10*68.4 + 6.25*162.5 - 5*29 - 161 = 1393.625 -> 1394
        # TDEE = 1393.625 * 1.55 = 2160.1 -> 2160
        # Deficit = min(500, 20% of 2160 = 432) -> 1728.1 -> tidied to 1730 (adjustment -430)
        # Protein: reference weight = min(68.4, 25*1.625^2 = 66.0) -> 66.0*1.6 = 105.6 -> 106 g
        # Fat: 25% of 1730 / 9 = 48.06 -> 48 g.  Carbs: (1730 - 424 - 432)/4 = 218.5 -> 219 g
        t = calc()
        self.assertEqual((t.bmr_kcal, t.tdee_kcal, t.adjustment_kcal, t.calorie_target), (1394, 2160, -430, 1730))
        self.assertEqual((t.protein_g, t.fat_g, t.carbs_g), (106, 48, 219))
        self.assertEqual((t.fiber_g, t.water_ml), (24, 2050))  # 14 g/1000 kcal; 30 ml/kg
        self.assertEqual(t.notes, ())

    def test_maintenance_example_worked_by_hand(self):
        # BMR = 800 + 1125 - 175 + 5 = 1755; TDEE = 1755*1.55 = 2720.25 -> 2720; no adjustment
        # Protein 1.2*80 = 96 g; fat 30%: 2720*.3/9 = 90.7 -> 91 g; carbs (2720-384-819)/4 = 379.25 -> 379 g
        t = calc(age=35, gender="male", height_cm=180, weight_kg=80, target_weight_kg=80, fitness_goal="maintain_weight")
        self.assertEqual((t.bmr_kcal, t.tdee_kcal, t.adjustment_kcal, t.calorie_target), (1755, 2720, 0, 2720))
        self.assertEqual((t.protein_g, t.fat_g, t.carbs_g, t.fiber_g, t.water_ml), (96, 91, 379, 38, 2400))

    def test_other_gender_uses_the_midpoint_constant(self):
        # 10*70 + 6.25*170 - 5*30 - 78 = 1534.5 -> 1535 (rounds half up)
        t = calc(gender="other", age=30, height_cm=170, weight_kg=70, target_weight_kg=70, fitness_goal="maintain_weight")
        self.assertEqual(t.bmr_kcal, 1535)

    def test_surplus_goals(self):
        maintain = calc(fitness_goal="maintain_weight", target_weight_kg=68.4)
        gain = calc(fitness_goal="gain_weight", target_weight_kg=72)
        muscle = calc(fitness_goal="build_muscle", target_weight_kg=70)
        self.assertEqual(gain.calorie_target - maintain.calorie_target, 300)
        self.assertEqual(muscle.calorie_target - maintain.calorie_target, 250)
        self.assertGreater(muscle.protein_g, maintain.protein_g)  # 1.8 g/kg vs 1.2 g/kg

    def test_improve_health_matches_maintenance_calories(self):
        a = calc(fitness_goal="improve_health", target_weight_kg=68.4)
        b = calc(fitness_goal="maintain_weight", target_weight_kg=68.4)
        self.assertEqual(a.calorie_target, b.calorie_target)

    def test_under_18_never_gets_a_deficit(self):
        # BMR = 550 + 1000 - 75 - 161 = 1314; TDEE = 2036.7 -> 2037; target tidied to 2040
        t = calc(age=15, height_cm=160, weight_kg=55, target_weight_kg=50)
        self.assertEqual(t.calorie_target, 2040)
        self.assertIn("minor", codes(t))
        self.assertGreaterEqual(t.calorie_target, t.tdee_kcal)

    def test_underweight_never_gets_a_deficit(self):
        # BMI = 50 / 1.7^2 = 17.3
        t = calc(age=30, height_cm=170, weight_kg=50, target_weight_kg=48, activity_level="sedentary")
        self.assertIn("underweight_no_deficit", codes(t))
        self.assertIn("target_underweight", codes(t))
        self.assertEqual(t.calorie_target, 1500)  # TDEE 1501.8 tidied; no deficit

    def test_minimum_calories_applied(self):
        # BMR 1157.75, TDEE 1389; 20% deficit would give 1111, below the 1200 minimum
        t = calc(age=50, height_cm=155, weight_kg=60, target_weight_kg=55, activity_level="sedentary")
        self.assertEqual(t.calorie_target, 1200)
        self.assertIn("min_calories_applied", codes(t))

    def test_minimum_men_is_higher(self):
        t = calc(gender="male", age=60, height_cm=160, weight_kg=60, target_weight_kg=55, activity_level="sedentary")
        self.assertGreaterEqual(t.calorie_target, min(1500, t.tdee_kcal))

    def test_maintenance_already_below_minimum(self):
        # BMI 20, TDEE 1065 which is below 1200: no deficit
        t = calc(age=80, height_cm=155, weight_kg=48, target_weight_kg=46, activity_level="sedentary")
        self.assertIn("maintenance_below_minimum", codes(t))
        self.assertLessEqual(abs(t.calorie_target - t.tdee_kcal), 5)

    def test_protein_uses_bmi_25_reference_weight_for_larger_bodies(self):
        # 170 cm, 120 kg: reference weight = 25 * 1.7^2 = 72.25 kg, not 120 kg
        t = calc(height_cm=170, weight_kg=120, target_weight_kg=90, age=40, activity_level="light")
        self.assertEqual(t.protein_g, half_up(1.6 * 72.25))

    def test_water_is_kept_in_a_sensible_range(self):
        self.assertEqual(calc(weight_kg=30, height_cm=130, target_weight_kg=30, age=20).water_ml, 1500)
        self.assertEqual(calc(weight_kg=200, height_cm=190, target_weight_kg=150).water_ml, 3500)

    def test_macros_always_add_up_to_the_calorie_target(self):
        profiles = product((13, 17, 25, 45, 70), ("male", "female", "other"), ACTIVITY_MULTIPLIERS,
                           ("lose_weight", "maintain_weight", "gain_weight", "build_muscle", "improve_health"),
                           ((150, 50), (175, 75), (190, 110)))
        for age, gender, activity, goal, (height, weight) in profiles:
            t = calculate_targets(age=age, gender=gender, height_cm=height, weight_kg=weight,
                                  target_weight_kg=weight, activity_level=activity, fitness_goal=goal)
            kcal = 4 * t.protein_g + 4 * t.carbs_g + 9 * t.fat_g
            self.assertLessEqual(abs(kcal - t.calorie_target), 10, (age, gender, activity, goal, height, weight))
            self.assertGreater(t.carbs_g, 0)
            self.assertLessEqual(4 * t.protein_g, 0.35 * t.calorie_target + 4)
            self.assertEqual(t.tdee_kcal + t.adjustment_kcal, t.calorie_target)
