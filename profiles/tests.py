from django.core.cache import cache
from django.db import IntegrityError, transaction
from rest_framework.test import APITestCase

from accounts.models import User

from .models import UserProfile

VALID = {
    "age": 29, "gender": "female", "height_cm": 162.5, "current_weight_kg": 68.4, "target_weight_kg": 62.0,
    "activity_level": "moderate", "fitness_goal": "lose_weight",
}


class ProfileTestCase(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = self.make_user("asha@example.com", "Asha Raman")
        self.other = self.make_user("ravi@example.com", "Ravi K")
        self.as_user(self.user)

    def make_user(self, email, name):
        user = User.objects.create_user(email, "Gr33n-Plate-Tracker!", full_name=name)
        UserProfile.objects.create(user=user)
        return user

    def as_user(self, user):
        self.client.force_authenticate(user=user)


class ProfileTests(ProfileTestCase):
    url = "/api/profile/"

    def test_new_profile_is_empty_and_incomplete(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.data["is_complete"])
        self.assertIsNone(res.data["age"])
        self.assertEqual(res.data["email"], "asha@example.com")

    def test_put_saves_everything_and_marks_complete(self):
        res = self.client.put(self.url, {**VALID, "full_name": "Asha R."}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertTrue(res.data["is_complete"])
        self.assertEqual(res.json()["current_weight_kg"], 68.4)  # sent to the browser as a number, not a string
        self.user.refresh_from_db()
        self.assertEqual(self.user.full_name, "Asha R.")
        self.assertEqual(UserProfile.objects.get(user=self.user).age, 29)

    def test_put_requires_every_profile_field(self):
        partial = {k: v for k, v in VALID.items() if k != "height_cm"}
        res = self.client.put(self.url, partial, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("height_cm", res.data)

    def test_patch_updates_one_field_and_keeps_the_rest(self):
        self.client.put(self.url, VALID, format="json")
        res = self.client.patch(self.url, {"current_weight_kg": 66.9}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["current_weight_kg"], 66.9)
        self.assertEqual(res.data["age"], 29)

    def test_out_of_range_values_are_rejected(self):
        cases = {"age": 5, "height_cm": 20, "current_weight_kg": 900, "target_weight_kg": 3}
        for field, bad in cases.items():
            res = self.client.put(self.url, {**VALID, field: bad}, format="json")
            self.assertEqual(res.status_code, 400, field)
            self.assertIn(field, res.data, field)

    def test_invalid_choices_are_rejected(self):
        for field, bad in {"gender": "robot", "activity_level": "olympian", "fitness_goal": "fly"}.items():
            res = self.client.put(self.url, {**VALID, field: bad}, format="json")
            self.assertEqual(res.status_code, 400, field)

    def test_weight_loss_goal_with_higher_target_is_rejected(self):
        res = self.client.put(self.url, {**VALID, "target_weight_kg": 75}, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("target_weight_kg", res.data)

    def test_weight_gain_goal_with_lower_target_is_rejected(self):
        res = self.client.put(self.url, {**VALID, "fitness_goal": "gain_weight", "target_weight_kg": 60}, format="json")
        self.assertEqual(res.status_code, 400)

    def test_goal_check_also_applies_to_patch(self):
        self.client.put(self.url, VALID, format="json")
        res = self.client.patch(self.url, {"target_weight_kg": 80}, format="json")
        self.assertEqual(res.status_code, 400)

    def test_email_cannot_be_changed_here(self):
        self.client.put(self.url, {**VALID, "email": "hacker@example.com"}, format="json")
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, "asha@example.com")

    def test_delete_and_post_are_not_allowed(self):
        self.assertEqual(self.client.delete(self.url).status_code, 405)
        self.assertEqual(self.client.post(self.url, VALID, format="json").status_code, 405)

    def test_missing_profile_row_is_created_on_demand(self):
        UserProfile.objects.filter(user=self.user).delete()
        self.assertEqual(self.client.get(self.url).status_code, 200)
        self.assertTrue(UserProfile.objects.filter(user=self.user).exists())


class DataIsolationTests(ProfileTestCase):
    url = "/api/profile/"

    def test_each_user_only_sees_and_changes_their_own_profile(self):
        self.client.put(self.url, {**VALID, "full_name": "Asha Raman"}, format="json")
        self.as_user(self.other)
        theirs = self.client.get(self.url)
        self.assertEqual(theirs.data["email"], "ravi@example.com")
        self.assertIsNone(theirs.data["age"])  # Asha's data is not visible to Ravi
        self.client.put(self.url, {**VALID, "age": 41, "gender": "male", "fitness_goal": "maintain_weight"}, format="json")
        self.assertEqual(UserProfile.objects.get(user=self.user).age, 29)  # Asha unchanged
        self.assertEqual(UserProfile.objects.get(user=self.other).age, 41)

    def test_anonymous_users_get_401(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get(self.url).status_code, 401)
        self.assertEqual(self.client.put(self.url, VALID, format="json").status_code, 401)


class DatabaseConstraintTests(ProfileTestCase):
    def test_database_rejects_values_that_bypass_the_api(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            UserProfile.objects.filter(user=self.user).update(age=3)
        with self.assertRaises(IntegrityError), transaction.atomic():
            UserProfile.objects.filter(user=self.user).update(current_weight_kg=999)

    def test_one_profile_per_user(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            UserProfile.objects.create(user=self.user)
