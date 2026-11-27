from datetime import date, timedelta

from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from meals.models import Meal, MealEntry
from profiles.models import UserProfile
from tracking.models import WaterIntake, WeightHistory

PROFILE = dict(age=29, gender="female", height_cm=162.5, current_weight_kg=68.4, target_weight_kg=62,
               activity_level="moderate", fitness_goal="lose_weight")  # target: 1730 kcal, 106 P, 219 C, 48 F, 24 fibre, 2050 ml


def make_user(email, complete=True):
    user = User.objects.create_user(email, "Gr33n-Plate-Tracker!", full_name=email.split("@")[0].title())
    UserProfile.objects.create(user=user, **(PROFILE if complete else {}))
    return user


def add_meal(user, day, meal_type="lunch", entries=(("Rice", 195, 4, 42, 0.4, 1),), eaten_at=None):
    """entries: (name, calories, protein, carbs, fat, fiber)"""
    meal = Meal.objects.create(user=user, date=day, meal_type=meal_type, eaten_at=eaten_at)
    for name, kcal, p, c, f, fib in entries:
        MealEntry.objects.create(meal=meal, food_name=name, quantity_g=100, calories=kcal, protein_g=p, carbs_g=c, fat_g=f, fiber_g=fib)
    return meal


class DashboardTestCase(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = make_user("asha@example.com")
        self.other = make_user("ravi@example.com")
        self.client.force_authenticate(self.user)
        self.today = timezone.localdate()

    def get(self, url):
        return self.client.get(url)


class TodayTests(DashboardTestCase):
    url = "/api/dashboard/today/"

    def test_requires_login(self):
        self.client.force_authenticate(None)
        for path in ("today", "weekly", "monthly"):
            self.assertEqual(self.get(f"/api/dashboard/{path}/").status_code, 401)

    def test_empty_day_shows_zeros_and_the_full_target_remaining(self):
        body = self.get(self.url).json()
        self.assertEqual(body["goals"]["calorie_target"], 1730)
        self.assertEqual(body["consumed"]["calories"], 0)
        self.assertEqual(body["remaining"]["calories"], 1730)
        self.assertEqual(body["meal_count"], 0)
        self.assertEqual(body["recent_meals"], [])
        self.assertEqual(body["water"], {"consumed_ml": 0, "target_ml": 2050, "remaining_ml": 2050})

    def test_totals_add_up_across_meals_and_entries(self):
        add_meal(self.user, self.today, "breakfast", [("Idli", 130, 4, 26, 0.4, 1), ("Sambar", 90, 4, 12, 3, 3)])
        add_meal(self.user, self.today, "lunch", [("Chicken biryani", 600, 30, 70, 20, 2)])
        body = self.get(self.url).json()
        self.assertEqual(body["consumed"]["calories"], 820)
        self.assertEqual(body["consumed"]["protein_g"], 38)
        self.assertEqual(body["consumed"]["carbs_g"], 108)
        self.assertEqual(body["consumed"]["fiber_g"], 6)
        self.assertEqual(body["meal_count"], 2)
        self.assertEqual(body["remaining"]["calories"], 910)
        self.assertEqual(body["remaining"]["protein_g"], 68)

    def test_going_over_target_gives_negative_remaining(self):
        add_meal(self.user, self.today, entries=[("Feast", 2000, 50, 200, 80, 5)])
        self.assertEqual(self.get(self.url).json()["remaining"]["calories"], -270)

    def test_other_days_and_other_users_are_excluded(self):
        add_meal(self.user, self.today - timedelta(days=1), entries=[("Yesterday", 500, 1, 1, 1, 1)])
        add_meal(self.other, self.today, entries=[("Not mine", 900, 1, 1, 1, 1)])
        body = self.get(self.url).json()
        self.assertEqual(body["consumed"]["calories"], 0)
        self.assertEqual(body["meal_count"], 0)

    def test_date_parameter_selects_the_day(self):
        day = date(2026, 3, 14)
        add_meal(self.user, day, entries=[("Old meal", 300, 10, 30, 10, 2)])
        body = self.get(f"{self.url}?date=2026-03-14").json()
        self.assertEqual((body["date"], body["consumed"]["calories"]), ("2026-03-14", 300))

    def test_bad_date_is_a_400(self):
        res = self.get(f"{self.url}?date=14-03-2026")
        self.assertEqual(res.status_code, 400)
        self.assertIn("date", res.json())

    def test_water_counts_only_that_day_and_user(self):
        WaterIntake.objects.create(user=self.user, date=self.today, amount_ml=250)
        WaterIntake.objects.create(user=self.user, date=self.today, amount_ml=500)
        WaterIntake.objects.create(user=self.user, date=self.today - timedelta(days=1), amount_ml=900)
        WaterIntake.objects.create(user=self.other, date=self.today, amount_ml=700)
        water = self.get(self.url).json()["water"]
        self.assertEqual((water["consumed_ml"], water["remaining_ml"]), (750, 1300))

    def test_recent_meals_are_newest_first_limited_to_five_and_private(self):
        for i in range(7):
            add_meal(self.user, self.today - timedelta(days=i), entries=[(f"Food {i}", 100 + i, 1, 1, 1, 1)])
        add_meal(self.other, self.today, entries=[("Secret", 1, 1, 1, 1, 1)])
        meals = self.get(self.url).json()["recent_meals"]
        self.assertEqual(len(meals), 5)
        self.assertEqual([m["date"] for m in meals], sorted([m["date"] for m in meals], reverse=True))
        self.assertEqual(meals[0]["foods"], ["Food 0"])
        self.assertNotIn("Secret", str(meals))

    def test_weight_progress(self):
        WeightHistory.objects.filter(user=self.user).delete()
        for days_ago, kg in ((20, 80), (10, 78), (0, 75)):
            WeightHistory.objects.create(user=self.user, date=self.today - timedelta(days=days_ago), weight_kg=kg)
        UserProfile.objects.filter(user=self.user).update(target_weight_kg=70, current_weight_kg=75)
        w = self.get(self.url).json()["weight"]
        self.assertEqual((w["start_kg"], w["current_kg"], w["target_kg"]), (80, 75, 70))
        self.assertEqual((w["progress_percent"], w["to_go_kg"]), (50, -5.0))
        self.assertEqual([h["weight_kg"] for h in w["history"]], [80, 78, 75])

    def test_weight_progress_is_capped_and_handles_a_maintain_goal(self):
        WeightHistory.objects.filter(user=self.user).delete()
        WeightHistory.objects.create(user=self.user, date=self.today, weight_kg=60)
        UserProfile.objects.filter(user=self.user).update(target_weight_kg=60, current_weight_kg=60)
        self.assertIsNone(self.get(self.url).json()["weight"]["progress_percent"])  # start == target
        UserProfile.objects.filter(user=self.user).update(target_weight_kg=70)
        self.assertEqual(self.get(self.url).json()["weight"]["progress_percent"], 0)  # moved away: not negative

    def test_user_without_a_finished_profile_still_gets_a_valid_response(self):
        self.client.force_authenticate(make_user("new@example.com", complete=False))
        body = self.get(self.url).json()
        self.assertIsNone(body["goals"])
        self.assertIsNone(body["remaining"])
        self.assertIsNone(body["weight"])


class WeeklyMonthlyTests(DashboardTestCase):
    def test_weekly_returns_seven_zero_filled_days_oldest_first(self):
        add_meal(self.user, self.today, entries=[("A", 1000, 40, 100, 30, 5)])
        add_meal(self.user, self.today - timedelta(days=2), entries=[("B", 1400, 60, 150, 40, 8)])
        add_meal(self.user, self.today - timedelta(days=9), entries=[("Too old", 5000, 1, 1, 1, 1)])
        body = self.get("/api/dashboard/weekly/").json()
        days = body["days"]
        self.assertEqual(len(days), 7)
        self.assertEqual(days[-1]["date"], self.today.isoformat())
        self.assertEqual(days[0]["date"], (self.today - timedelta(days=6)).isoformat())
        self.assertEqual([d["calories"] for d in days], [0, 0, 0, 0, 1400, 0, 1000])
        self.assertEqual(body["calorie_target"], 1730)
        self.assertEqual(body["summary"], {"days_logged": 2, "total_days": 7, "avg_calories": 1200.0,
                                           "avg_protein_g": 50.0, "avg_carbs_g": 125.0, "avg_fat_g": 35.0})

    def test_weekly_with_no_data_has_no_averages(self):
        summary = self.get("/api/dashboard/weekly/").json()["summary"]
        self.assertEqual((summary["days_logged"], summary["avg_calories"]), (0, None))

    def test_weekly_end_parameter_and_privacy(self):
        add_meal(self.other, date(2026, 5, 10), entries=[("Theirs", 777, 1, 1, 1, 1)])
        add_meal(self.user, date(2026, 5, 10), entries=[("Mine", 400, 1, 1, 1, 1)])
        body = self.get("/api/dashboard/weekly/?end=2026-05-12").json()
        self.assertEqual(body["days"][4]["date"], "2026-05-10")
        self.assertEqual(body["days"][4]["calories"], 400)
        self.assertEqual(self.get("/api/dashboard/weekly/?end=nope").status_code, 400)

    def test_weekly_uses_two_queries(self):
        add_meal(self.user, self.today)
        with self.assertNumQueries(2):  # goals + one grouped aggregate, however many meals exist
            self.get("/api/dashboard/weekly/")

    def test_monthly_covers_every_day_including_leap_february(self):
        add_meal(self.user, date(2024, 2, 29), entries=[("Leap day", 900, 1, 1, 1, 1)])
        body = self.get("/api/dashboard/monthly/?month=2024-02").json()
        self.assertEqual(len(body["days"]), 29)
        self.assertEqual(body["days"][-1]["calories"], 900)
        self.assertEqual(body["summary"]["days_logged"], 1)
        self.assertEqual(body["month"], "2024-02")

    def test_monthly_defaults_to_the_current_month_and_validates(self):
        body = self.get("/api/dashboard/monthly/").json()
        self.assertEqual(body["month"], self.today.strftime("%Y-%m"))
        for bad in ("2026-13", "2026", "abcd-ef", "2026-1-1"):
            self.assertEqual(self.get(f"/api/dashboard/monthly/?month={bad}").status_code, 400, bad)


class DataIntegrityTests(DashboardTestCase):
    def test_entries_reject_negative_nutrition_and_zero_quantity(self):
        meal = add_meal(self.user, self.today)
        with self.assertRaises(IntegrityError), transaction.atomic():
            MealEntry.objects.create(meal=meal, food_name="Bad", quantity_g=100, calories=-1)
        with self.assertRaises(IntegrityError), transaction.atomic():
            MealEntry.objects.create(meal=meal, food_name="Bad", quantity_g=0, calories=10)

    def test_water_amount_range_and_one_weight_per_day(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            WaterIntake.objects.create(user=self.user, amount_ml=0)
        with self.assertRaises(IntegrityError), transaction.atomic():
            WaterIntake.objects.create(user=self.user, amount_ml=9000)
        with self.assertRaises(IntegrityError), transaction.atomic():
            WeightHistory.objects.create(user=self.user, date=self.today, weight_kg=70)  # onboarding already logged today

    def test_deleting_a_meal_removes_its_entries_and_the_totals_follow(self):
        meal = add_meal(self.user, self.today, entries=[("X", 400, 1, 1, 1, 1)])
        self.assertEqual(self.get("/api/dashboard/today/").json()["consumed"]["calories"], 400)
        meal.delete()
        self.assertEqual(MealEntry.objects.count(), 0)
        self.assertEqual(self.get("/api/dashboard/today/").json()["consumed"]["calories"], 0)


class InsightsTests(DashboardTestCase):
    url = "/api/dashboard/insights/"

    def test_insights_returns_daily_trends_and_summary(self):
        add_meal(self.user, self.today, "breakfast", [
            ("Oats", 150, 5, 27, 3, 4), ("Banana", 100, 1, 23, 0, 3),
        ])
        add_meal(self.user, self.today, "lunch", [("Rice", 300, 6, 65, 1, 2)])
        body = self.get(self.url).json()
        self.assertEqual(body["days"][-1]["calories"], 550)
        self.assertEqual(body["summary"]["days_logged"], 1)
        self.assertEqual(body["nutrient_totals"]["protein_g"], 12)
        self.assertEqual(body["target_adherence"]["days_logged"], 1)
        self.assertEqual(body["target_adherence"]["days_at_or_below_calorie_target"], 1)
        self.assertEqual({row["meal_type"] for row in body["meal_breakdown"]}, {"breakfast", "lunch"})
        self.assertEqual(body["top_foods"][0]["food_name"], "Banana")

    def test_insights_respect_selected_range_and_user_privacy(self):
        add_meal(self.user, self.today, entries=[("My meal", 400, 10, 40, 10, 5)])
        add_meal(self.other, self.today, entries=[("Private meal", 900, 20, 80, 30, 4)])
        add_meal(self.user, self.today - timedelta(days=40), entries=[("Outside range", 1000, 1, 1, 1, 1)])
        body = self.get(f"{self.url}?start={self.today.isoformat()}&end={self.today.isoformat()}").json()
        self.assertEqual(body["summary"]["days_logged"], 1)
        self.assertEqual(body["nutrient_totals"]["calories"], 400)
        self.assertNotIn("Private meal", str(body))
        self.assertNotIn("Outside range", str(body))

    def test_insights_validate_dates_and_limit_range(self):
        self.assertEqual(self.get(f"{self.url}?start=bad").status_code, 400)
        self.assertEqual(self.get(f"{self.url}?start={self.today.isoformat()}&end=2020-01-01").status_code, 400)
        old = (self.today - timedelta(days=366)).isoformat()
        self.assertEqual(self.get(f"{self.url}?start={old}&end={self.today.isoformat()}").status_code, 400)

    def test_insights_requires_authentication(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.get(self.url).status_code, 401)
