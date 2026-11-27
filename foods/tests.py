from django.core.cache import cache
from rest_framework.test import APITestCase
from accounts.models import User
from .models import Food


class FoodCatalogTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user("fooduser@example.com", "Strong-Pass-123", full_name="Food User")
        self.client.force_authenticate(self.user)
        self.apple = Food.objects.create(
            name="Apple", category=Food.Category.FRUITS, calories_kcal=52,
            protein_g=0.3, carbohydrates_g=13.8, fat_g=0.2, fiber_g=2.4,
        )
        Food.objects.create(name="Spinach", category=Food.Category.VEGETABLES, calories_kcal=23)

    def test_list_search_and_category_filter(self):
        response = self.client.get("/api/foods/?q=app")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["name"], "Apple")
        response = self.client.get("/api/foods/?category=vegetables")
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["name"], "Spinach")

    def test_categories_returns_available_categories(self):
        response = self.client.get("/api/foods/categories/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual({item["value"] for item in response.data}, {"fruits", "vegetables"})

    def test_nutrition_calculation_scales_from_100g(self):
        response = self.client.post(f"/api/foods/{self.apple.id}/nutrition/", {"quantity_g": "150"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["calories_kcal"], 78.0)
        self.assertEqual(response.data["protein_g"], 0.45)
        self.assertEqual(response.data["quantity_g"], 150.0)

    def test_invalid_quantity_is_rejected(self):
        response = self.client.post(f"/api/foods/{self.apple.id}/nutrition/", {"quantity_g": 0}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_food_catalog_requires_authentication(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get("/api/foods/").status_code, 401)
