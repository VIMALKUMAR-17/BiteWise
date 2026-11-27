from django.core.cache import cache
from rest_framework.test import APITestCase

from accounts.models import User
from tracking.models import WeightHistory

from .models import NutritionGoals, UserProfile

VALID = {"age": 29, "gender": "female", "height_cm": 162.5, "current_weight_kg": 68.4, "target_weight_kg": 62.0,
         "activity_level": "moderate", "fitness_goal": "lose_weight"}


class GoalsTestCase(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user("asha@example.com", "Gr33n-Plate-Tracker!", full_name="Asha")
        UserProfile.objects.create(user=self.user)
        self.client.force_authenticate(self.user)


class GoalsSyncTests(GoalsTestCase):
    def test_incomplete_profile_has_no_goals(self):
        res = self.client.get("/api/goals/")
        self.assertEqual(res.status_code, 404)
        self.assertFalse(NutritionGoals.objects.filter(user=self.user).exists())

    def test_saving_the_profile_creates_goals_and_first_weight_entry(self):
        self.assertEqual(self.client.put("/api/profile/", VALID, format="json").status_code, 200)
        res = self.client.get("/api/goals/")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual((body["calorie_target"], body["protein_g"], body["carbs_g"], body["fat_g"]), (1730, 106, 219, 48))
        self.assertEqual((body["bmr_kcal"], body["tdee_kcal"], body["adjustment_kcal"], body["activity_multiplier"]), (1394, 2160, -430, 1.55))
        self.assertEqual(sum(body["macro_percent"].values()), 100)
        self.assertEqual(WeightHistory.objects.filter(user=self.user).count(), 1)

    def test_changing_the_profile_recalculates_targets(self):
        self.client.put("/api/profile/", VALID, format="json")
        before = self.client.get("/api/goals/").json()["calorie_target"]
        self.client.patch("/api/profile/", {"activity_level": "active"}, format="json")
        after = self.client.get("/api/goals/").json()["calorie_target"]
        self.assertGreater(after, before)
        self.assertEqual(NutritionGoals.objects.filter(user=self.user).count(), 1)

    def test_goals_are_calculated_on_first_use_for_older_accounts(self):
        self.client.put("/api/profile/", VALID, format="json")
        NutritionGoals.objects.filter(user=self.user).delete()  # like an account created before goals existed
        self.assertEqual(self.client.get("/api/goals/").json()["calorie_target"], 1730)

    def test_safety_notes_are_returned(self):
        self.client.put("/api/profile/", {**VALID, "age": 15}, format="json")
        notes = self.client.get("/api/goals/").json()["notes"]
        self.assertIn("minor", [n["code"] for n in notes])

    def test_a_rejected_profile_update_changes_nothing(self):
        self.client.put("/api/profile/", VALID, format="json")
        self.client.put("/api/profile/", {**VALID, "age": 5}, format="json")  # 400
        self.assertEqual(self.client.get("/api/goals/").json()["calorie_target"], 1730)

    def test_goals_are_per_user(self):
        self.client.put("/api/profile/", VALID, format="json")
        other = User.objects.create_user("ravi@example.com", "Gr33n-Plate-Tracker!", full_name="Ravi")
        UserProfile.objects.create(user=other)
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get("/api/goals/").status_code, 404)  # Asha's goals are not visible
        self.client.put("/api/profile/", {**VALID, "gender": "male", "fitness_goal": "build_muscle", "target_weight_kg": 72}, format="json")
        theirs = self.client.get("/api/goals/").json()["calorie_target"]
        self.client.force_authenticate(self.user)
        self.assertNotEqual(theirs, self.client.get("/api/goals/").json()["calorie_target"])

    def test_anonymous_gets_401(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/goals/").status_code, 401)

    def test_goals_table_rejects_absurd_calories(self):
        from django.db import IntegrityError, transaction
        self.client.put("/api/profile/", VALID, format="json")
        with self.assertRaises(IntegrityError), transaction.atomic():
            NutritionGoals.objects.filter(user=self.user).update(calorie_target=50)


class WeightSyncTests(GoalsTestCase):
    def weights(self):
        return list(WeightHistory.objects.filter(user=self.user).values_list("weight_kg", flat=True))

    def test_resaving_same_weight_adds_nothing(self):
        self.client.put("/api/profile/", VALID, format="json")
        self.client.put("/api/profile/", {**VALID, "age": 30}, format="json")
        self.assertEqual(len(self.weights()), 1)

    def test_new_weight_is_recorded_once_per_day(self):
        self.client.put("/api/profile/", VALID, format="json")
        self.client.patch("/api/profile/", {"current_weight_kg": 67.9}, format="json")
        self.client.patch("/api/profile/", {"current_weight_kg": 67.5}, format="json")
        self.assertEqual([float(w) for w in self.weights()], [67.5])  # same day: updated, not duplicated
