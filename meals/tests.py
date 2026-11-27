from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from assistant.models import FoodAnalysisReview
from foods.models import Food
from .models import Meal, MealEntry


class MealDiaryAPITests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(email="diary@example.test", password="StrongPass123!", full_name="Diary User")
        self.other = get_user_model().objects.create_user(email="other@example.test", password="StrongPass123!", full_name="Other User")
        self.food = Food.objects.create(name="Banana", category=Food.Category.FRUITS, calories_kcal=89, protein_g=1.1, carbohydrates_g=22.8, fat_g=0.3, fiber_g=2.6)
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_create_meal_calculates_nutrients_from_catalog(self):
        response = self.client.post("/api/meals/", {"meal_type": "breakfast", "date": "2026-11-23", "items": [{"food_id": self.food.pk, "quantity_g": "150"}]}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["totals"]["calories"], 133.5)
        self.assertEqual(response.data["entries"][0]["food_name"], "Banana")

    def test_list_is_scoped_to_authenticated_user_and_date(self):
        Meal.objects.create(user=self.other, meal_type="breakfast", date="2026-11-23")
        meal = Meal.objects.create(user=self.user, meal_type="lunch", date="2026-11-23")
        response = self.client.get("/api/meals/?date=2026-11-23")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["id"] for item in response.data], [meal.id])

    def test_delete_meal_removes_entries(self):
        meal = Meal.objects.create(user=self.user, meal_type="dinner", date="2026-11-23")
        entry = MealEntry.objects.create(meal=meal, food_name="Banana", quantity_g=100)
        response = self.client.delete(f"/api/meals/{meal.id}/")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(MealEntry.objects.filter(pk=entry.pk).exists())

    def test_user_cannot_delete_another_users_meal(self):
        meal = Meal.objects.create(user=self.other, meal_type="dinner", date="2026-11-23")
        response = self.client.delete(f"/api/meals/{meal.id}/")
        self.assertEqual(response.status_code, 404)

    def test_confirmed_review_can_be_logged_only_once(self):
        review = FoodAnalysisReview.objects.create(user=self.user, items=[{
            "food_id": self.food.pk, "food_name": "Banana", "quantity_g": "150", "calories_kcal": "133.50",
            "protein_g": "1.65", "carbohydrates_g": "34.20", "fat_g": "0.45", "fiber_g": "3.90",
        }], totals={})
        payload = {"review_id": review.pk, "meal_type": "breakfast", "date": "2026-11-23"}
        first = self.client.post("/api/meals/from-review/", payload, format="json")
        second = self.client.post("/api/meals/from-review/", payload, format="json")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(Meal.objects.filter(user=self.user).count(), 1)
        self.assertEqual(first.data["meal"]["totals"]["calories"], 133.5)

    def test_authentication_required(self):
        self.client.force_authenticate(user=None)
        response = self.client.get("/api/meals/")
        self.assertEqual(response.status_code, 401)
