from django.core.cache import cache
from rest_framework.test import APITestCase

from profiles.models import UserProfile

from .models import User

STRONG = "Gr33n-Plate-Tracker!"


def register_payload(**overrides):
    data = {"full_name": "Asha Raman", "email": "asha@example.com", "password": STRONG, "confirm_password": STRONG}
    data.update(overrides)
    return data


class AuthTestCase(APITestCase):
    def setUp(self):
        cache.clear()  # throttle counters live in the cache; start each test clean


class RegistrationTests(AuthTestCase):
    url = "/api/auth/register/"

    def test_register_creates_user_profile_and_returns_tokens(self):
        res = self.client.post(self.url, register_payload(), format="json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(set(res.data), {"access", "refresh", "user"})
        self.assertEqual(res.data["user"]["email"], "asha@example.com")
        user = User.objects.get(email="asha@example.com")
        self.assertTrue(UserProfile.objects.filter(user=user).exists())
        self.assertNotEqual(user.password, STRONG)  # stored hashed
        self.assertTrue(user.password.startswith("pbkdf2_"))

    def test_email_is_normalised_to_lowercase(self):
        self.client.post(self.url, register_payload(email="  Asha@Example.COM "), format="json")
        self.assertTrue(User.objects.filter(email="asha@example.com").exists())

    def test_duplicate_email_is_rejected_case_insensitively(self):
        self.client.post(self.url, register_payload(), format="json")
        res = self.client.post(self.url, register_payload(email="ASHA@example.com"), format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("email", res.data)

    def test_password_mismatch_is_rejected(self):
        res = self.client.post(self.url, register_payload(confirm_password="different-One-1"), format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("confirm_password", res.data)

    def test_weak_passwords_are_rejected(self):
        for weak in ("short1", "12345678901", "password123"):
            res = self.client.post(self.url, register_payload(password=weak, confirm_password=weak), format="json")
            self.assertEqual(res.status_code, 400, weak)
            self.assertIn("password", res.data, weak)
        self.assertEqual(User.objects.count(), 0)

    def test_password_similar_to_email_is_rejected(self):
        res = self.client.post(
            self.url, register_payload(email="tigerlily@example.com", password="tigerlily99", confirm_password="tigerlily99"), format="json"
        )
        self.assertEqual(res.status_code, 400)

    def test_missing_and_invalid_fields(self):
        res = self.client.post(self.url, {"email": "not-an-email"}, format="json")
        self.assertEqual(res.status_code, 400)
        for field in ("full_name", "email", "password", "confirm_password"):
            self.assertIn(field, res.data)

    def test_stale_authorization_header_does_not_block_public_endpoint(self):
        res = self.client.post(self.url, register_payload(), format="json", HTTP_AUTHORIZATION="Bearer expired.garbage.token")
        self.assertEqual(res.status_code, 201)


class LoginTests(AuthTestCase):
    url = "/api/auth/login/"

    def setUp(self):
        super().setUp()
        User.objects.create_user("asha@example.com", STRONG, full_name="Asha Raman")

    def test_login_returns_tokens_and_user(self):
        res = self.client.post(self.url, {"email": "asha@example.com", "password": STRONG}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(set(res.data), {"access", "refresh", "user"})
        self.assertEqual(res.data["user"]["full_name"], "Asha Raman")

    def test_login_email_is_case_insensitive(self):
        res = self.client.post(self.url, {"email": " ASHA@example.com", "password": STRONG}, format="json")
        self.assertEqual(res.status_code, 200)

    def test_wrong_password_and_unknown_email_give_the_same_error(self):
        bad_pw = self.client.post(self.url, {"email": "asha@example.com", "password": "nope-nope-1"}, format="json")
        unknown = self.client.post(self.url, {"email": "ghost@example.com", "password": STRONG}, format="json")
        self.assertEqual(bad_pw.status_code, 401)
        self.assertEqual(unknown.status_code, 401)
        self.assertEqual(bad_pw.data["detail"], "Incorrect email or password.")
        self.assertEqual(bad_pw.data["detail"], unknown.data["detail"])

    def test_inactive_user_cannot_log_in(self):
        User.objects.filter(email="asha@example.com").update(is_active=False)
        res = self.client.post(self.url, {"email": "asha@example.com", "password": STRONG}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_repeated_attempts_are_throttled(self):
        codes = [self.client.post(self.url, {"email": "asha@example.com", "password": "x"}, format="json").status_code for _ in range(12)]
        self.assertIn(429, codes)


class TokenTests(AuthTestCase):
    def setUp(self):
        super().setUp()
        res = self.client.post("/api/auth/register/", register_payload(), format="json")
        self.access, self.refresh = res.data["access"], res.data["refresh"]

    def test_protected_endpoint_requires_a_token(self):
        self.assertEqual(self.client.get("/api/profile/").status_code, 401)
        self.assertEqual(self.client.get("/api/profile/", HTTP_AUTHORIZATION="Bearer garbage").status_code, 401)

    def test_access_token_grants_access(self):
        res = self.client.get("/api/profile/", HTTP_AUTHORIZATION=f"Bearer {self.access}")
        self.assertEqual(res.status_code, 200)

    def test_refresh_rotates_and_old_refresh_token_stops_working(self):
        first = self.client.post("/api/auth/refresh/", {"refresh": self.refresh}, format="json")
        self.assertEqual(first.status_code, 200)
        self.assertIn("access", first.data)
        self.assertNotEqual(first.data["refresh"], self.refresh)
        reuse = self.client.post("/api/auth/refresh/", {"refresh": self.refresh}, format="json")
        self.assertEqual(reuse.status_code, 401)

    def test_access_token_cannot_be_used_as_refresh_token(self):
        res = self.client.post("/api/auth/refresh/", {"refresh": self.access}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_logout_blacklists_the_refresh_token(self):
        out = self.client.post("/api/auth/logout/", {"refresh": self.refresh}, format="json", HTTP_AUTHORIZATION=f"Bearer {self.access}")
        self.assertEqual(out.status_code, 204)
        res = self.client.post("/api/auth/refresh/", {"refresh": self.refresh}, format="json")
        self.assertEqual(res.status_code, 401)

    def test_logout_requires_authentication(self):
        self.assertEqual(self.client.post("/api/auth/logout/", {"refresh": self.refresh}, format="json").status_code, 401)

    def test_cannot_log_out_someone_elses_token(self):
        other = self.client.post("/api/auth/register/", register_payload(email="ravi@example.com", full_name="Ravi K"), format="json")
        res = self.client.post("/api/auth/logout/", {"refresh": other.data["refresh"]}, format="json", HTTP_AUTHORIZATION=f"Bearer {self.access}")
        self.assertEqual(res.status_code, 400)
        still_ok = self.client.post("/api/auth/refresh/", {"refresh": other.data["refresh"]}, format="json")
        self.assertEqual(still_ok.status_code, 200)
