from datetime import date
from django.utils import timezone

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from profiles.models import UserProfile
from .models import WaterIntake, WeightHistory


class TrackingApiTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(email="track@example.com", password="Strong-pass-123", full_name="Track User")
        self.profile = UserProfile.objects.create(
            user=self.user, age=25, gender="male", height_cm=175, current_weight_kg=75,
            target_weight_kg=70, activity_level="moderate", fitness_goal="lose_weight",
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_water_create_summary_and_delete_are_user_scoped(self):
        response = self.client.post("/api/tracking/water/", {"date": "2026-11-23", "amount_ml": 350}, format="json")
        self.assertEqual(response.status_code, 201)
        pk = response.data["id"]
        summary = self.client.get("/api/tracking/water/?date=2026-11-23")
        self.assertEqual(summary.data["total_ml"], 350)
        self.assertEqual(summary.data["target_ml"], 2250)
        self.assertEqual(self.client.delete(f"/api/tracking/water/{pk}/").status_code, 204)

    def test_weight_upserts_by_date_and_updates_profile(self):
        today = timezone.localdate()
        payload = {"date": today.isoformat(), "weight_kg": "73.4"}
        first = self.client.post("/api/tracking/weight/", payload, format="json")
        self.assertEqual(first.status_code, 200)
        second = self.client.post("/api/tracking/weight/", {**payload, "weight_kg": "73.1"}, format="json")
        self.assertEqual(second.status_code, 200)
        self.assertEqual(
            WeightHistory.objects.filter(user=self.user, date=today).count(),
            1
        )
        self.profile.refresh_from_db()
        self.assertEqual(str(self.profile.current_weight_kg), "73.1")

    def test_other_user_cannot_delete_water_entry(self):
        row = WaterIntake.objects.create(user=self.user, amount_ml=250)
        other = get_user_model().objects.create_user(email="other@example.com", password="Strong-pass-123", full_name="Other")
        self.client.force_authenticate(other)
        response = self.client.delete(f"/api/tracking/water/{row.pk}/")
        self.assertEqual(response.status_code, 404)
        self.assertTrue(WaterIntake.objects.filter(pk=row.pk).exists())
