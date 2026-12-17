import logging
from unittest.mock import Mock, patch

from django.core.cache import cache
from django.db import IntegrityError
from django.test import override_settings
import requests
from rest_framework.test import APITestCase

from accounts.models import User
from .models import Food
from .usda import import_usda_food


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


@override_settings(
    USDA_API_KEY="test-usda-secret-key",
    USDA_BASE_URL="https://api.nal.usda.gov/fdc/v1",
)
class USDAIntegrationTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            "usdauser@example.com",
            "Strong-Pass-123",
            full_name="USDA User",
        )
        self.client.force_authenticate(self.user)

    def _mock_response(self, status_code=200, json_data=None, json_error=None):
        resp = Mock()
        resp.status_code = status_code
        if json_error is not None:
            resp.json.side_effect = json_error
        else:
            resp.json.return_value = json_data
        return resp

    def test_external_endpoints_require_authentication(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get("/api/foods/external/search/?q=oats").status_code, 401)
        self.assertEqual(
            self.client.post("/api/foods/external/import/", {"source_id": "171688"}, format="json").status_code,
            401,
        )

    @patch("foods.usda.requests.get")
    def test_search_success_and_response_mapping_and_page_size_clamp(self, mock_get):
        mock_get.return_value = self._mock_response(
            json_data={
                "foods": [
                    {
                        "fdcId": 171688,
                        "description": "Apples, raw, with skin",
                        "brandOwner": "",
                        "foodCategory": "Fruits and Fruit Juices",
                        "dataType": "SR Legacy",
                        "foodNutrients": [
                            {"nutrientNumber": "208", "nutrientName": "Energy", "unitName": "KCAL", "value": 52},
                            {"nutrientNumber": "203", "nutrientName": "Protein", "unitName": "G", "value": 0.26},
                            {"nutrientNumber": "205", "nutrientName": "Carbohydrate, by difference", "unitName": "G", "value": 13.81},
                            {"nutrientNumber": "204", "nutrientName": "Total lipid (fat)", "unitName": "G", "value": 0.17},
                            {"nutrientNumber": "291", "nutrientName": "Fiber, total dietary", "unitName": "G", "value": 2.4},
                            {"nutrientNumber": "269", "nutrientName": "Total Sugars", "unitName": "G", "value": 10.39},
                            {"nutrientNumber": "307", "nutrientName": "Sodium, Na", "unitName": "MG", "value": 1},
                        ],
                    },
                    {
                        "fdcId": 999001,
                        "description": "Sparkling Oat Beverage",
                        "brandName": "Botanical Co",
                        "foodNutrients": [
                            {"nutrientNumber": "268", "nutrientName": "Energy", "unitName": "kJ", "value": 418.4},
                        ],
                    },
                ]
            }
        )

        response = self.client.get("/api/foods/external/search/?q=apple&page_size=200")
        self.assertEqual(response.status_code, 200)

        mock_get.assert_called_once()
        called_url = mock_get.call_args.args[0]
        called_params = mock_get.call_args.kwargs["params"]
        self.assertEqual(called_url, "https://api.nal.usda.gov/fdc/v1/foods/search")
        self.assertEqual(called_params["api_key"], "test-usda-secret-key")
        self.assertEqual(called_params["query"], "apple")
        self.assertEqual(called_params["pageSize"], 25)

        results = response.data["results"]
        self.assertEqual(len(results), 2)
        first = results[0]
        self.assertEqual(
            first,
            {
                "source_id": "171688",
                "name": "Apples, raw, with skin",
                "brand": "",
                "description": "Fruits and Fruit Juices · SR Legacy",
                "calories_kcal": 52.0,
                "protein_g": 0.26,
                "carbohydrates_g": 13.81,
                "fat_g": 0.17,
                "fiber_g": 2.4,
                "sugar_g": 10.39,
                "sodium_mg": 1.0,
            },
        )
        # Missing macros safely default to 0.0; energy in kJ (268) converts to kcal
        second = results[1]
        self.assertEqual(second["source_id"], "999001")
        self.assertEqual(second["brand"], "Botanical Co")
        self.assertEqual(second["calories_kcal"], 100.0)
        self.assertEqual(second["protein_g"], 0.0)
        self.assertEqual(second["sodium_mg"], 0.0)

    @patch("foods.usda.requests.get")
    def test_search_empty_or_whitespace_query_rejected(self, mock_get):
        self.assertEqual(self.client.get("/api/foods/external/search/").status_code, 400)
        self.assertEqual(self.client.get("/api/foods/external/search/?q=%20%20").status_code, 400)
        mock_get.assert_not_called()

    @patch("foods.usda.requests.get")
    def test_usda_timeout_unavailable_invalid_key_and_malformed_do_not_leak_api_key(self, mock_get):
        mock_get.side_effect = requests.Timeout("timeout with api_key=test-usda-secret-key")
        with self.assertLogs("foods.usda", level=logging.WARNING) as logs:
            resp_timeout = self.client.get("/api/foods/external/search/?q=oats")
        self.assertEqual(resp_timeout.status_code, 504)
        self.assertNotIn("test-usda-secret-key", resp_timeout.content.decode())
        self.assertNotIn("test-usda-secret-key", " ".join(logs.output))

        mock_get.side_effect = requests.ConnectionError("failed url api_key=test-usda-secret-key")
        with self.assertLogs("foods.usda", level=logging.WARNING) as logs:
            resp_conn = self.client.get("/api/foods/external/search/?q=oats")
        self.assertEqual(resp_conn.status_code, 502)
        self.assertNotIn("test-usda-secret-key", resp_conn.content.decode())
        self.assertNotIn("test-usda-secret-key", " ".join(logs.output))

        mock_get.side_effect = None
        mock_get.return_value = self._mock_response(status_code=403, json_data={"error": {"message": "API_KEY_INVALID"}})
        with self.assertLogs("foods.usda", level=logging.ERROR) as logs:
            resp_auth = self.client.get("/api/foods/external/search/?q=oats")
        self.assertEqual(resp_auth.status_code, 503)
        self.assertNotIn("test-usda-secret-key", resp_auth.content.decode())
        self.assertNotIn("test-usda-secret-key", " ".join(logs.output))

        mock_get.return_value = self._mock_response(status_code=200, json_error=ValueError("bad json"))
        with self.assertLogs("foods.usda", level=logging.WARNING) as logs:
            resp_malformed = self.client.get("/api/foods/external/search/?q=oats")
        self.assertEqual(resp_malformed.status_code, 502)
        self.assertNotIn("test-usda-secret-key", " ".join(logs.output))

    @override_settings(USDA_API_KEY="")
    @patch("foods.usda.requests.get")
    def test_missing_usda_api_key_returns_503(self, mock_get):
        resp = self.client.get("/api/foods/external/search/?q=oats")
        self.assertEqual(resp.status_code, 503)
        mock_get.assert_not_called()

    @patch("foods.usda.requests.get")
    def test_import_success_and_duplicate_returns_existing(self, mock_get):
        mock_get.return_value = self._mock_response(
            json_data={
                "fdcId": 173944,
                "description": "Bananas, raw",
                "foodCategory": {"description": "Fruits and Fruit Juices"},
                "dataType": "SR Legacy",
                "foodNutrients": [
                    {"nutrient": {"number": "208", "name": "Energy", "unitName": "kcal"}, "amount": 89},
                    {"nutrient": {"number": "203", "name": "Protein", "unitName": "g"}, "amount": 1.09},
                    {"nutrient": {"number": "205", "name": "Carbohydrate, by difference", "unitName": "g"}, "amount": 22.84},
                    {"nutrient": {"number": "204", "name": "Total lipid (fat)", "unitName": "g"}, "amount": 0.33},
                    {"nutrient": {"number": "291", "name": "Fiber, total dietary", "unitName": "g"}, "amount": 2.6},
                    {"nutrient": {"number": "269", "name": "Sugars, total including NLEA", "unitName": "g"}, "amount": 12.23},
                    {"nutrient": {"number": "307", "name": "Sodium, Na", "unitName": "mg"}, "amount": 1},
                ],
            }
        )

        resp = self.client.post("/api/foods/external/import/", {"source_id": "173944"}, format="json")
        self.assertEqual(resp.status_code, 201)
        self.assertTrue(resp.data["created"])
        self.assertEqual(resp.data["food"]["name"], "Bananas, raw")
        self.assertEqual(resp.data["food"]["category"], Food.Category.FRUITS)
        self.assertEqual(resp.data["food"]["source"], "USDA")
        self.assertEqual(resp.data["food"]["calories_kcal"], 89.0)

        saved = Food.objects.get(source="USDA", source_id="173944")
        self.assertEqual(float(saved.sugar_g), 12.23)
        self.assertEqual(float(saved.sodium_mg), 1.0)
        self.assertEqual(float(saved.serving_size_g), 100.0)

        # Second import returns existing Food with created=False without calling USDA again
        mock_get.reset_mock()
        dup_resp = self.client.post("/api/foods/external/import/", {"source_id": "173944"}, format="json")
        self.assertEqual(dup_resp.status_code, 200)
        self.assertFalse(dup_resp.data["created"])
        self.assertEqual(dup_resp.data["food"]["id"], saved.id)
        mock_get.assert_not_called()

    @patch("foods.usda.requests.get")
    def test_import_defaults_unknown_category_to_other_and_handles_name_collision(self, mock_get):
        Food.objects.create(name="Mystery Bar", calories_kcal=200, source="BiteWise")
        mock_get.return_value = self._mock_response(
            json_data={
                "fdcId": 555111,
                "description": "Mystery Bar",
                "dataType": "Branded",
                "servingSize": 50,
                "servingSizeUnit": "g",
                "labelNutrients": {
                    "calories": {"value": 120},
                    "protein": {"value": 5},
                    "carbohydrates": {"value": 15},
                    "fat": {"value": 4},
                    "fiber": {"value": 2},
                    "sugars": {"value": 6},
                    "sodium": {"value": 95},
                },
            }
        )

        resp = self.client.post("/api/foods/external/import/", {"source_id": "555111"}, format="json")
        self.assertEqual(resp.status_code, 201)
        self.assertTrue(resp.data["created"])
        self.assertEqual(resp.data["food"]["category"], Food.Category.OTHER)
        # Per-100g scaling from 50g serving (x2)
        self.assertEqual(resp.data["food"]["calories_kcal"], 240.0)
        self.assertEqual(resp.data["food"]["protein_g"], 10.0)

        # Composite USDA groups route milk vs eggs & juice appropriately
        mock_get.return_value = self._mock_response(
            json_data={
                "fdcId": 555112,
                "description": "Milk, whole",
                "foodCategory": {"description": "Dairy and Egg Products"},
                "foodNutrients": [{"nutrient": {"number": "208", "name": "Energy", "unitName": "kcal"}, "amount": 61}],
            }
        )
        milk_resp = self.client.post("/api/foods/external/import/", {"source_id": "555112"}, format="json")
        self.assertEqual(milk_resp.status_code, 201)
        self.assertEqual(milk_resp.data["food"]["category"], Food.Category.DAIRY)

        mock_get.return_value = self._mock_response(
            json_data={
                "fdcId": 555113,
                "description": "Apple juice, unsweetened",
                "foodCategory": {"description": "Fruits and Fruit Juices"},
                "foodNutrients": [{"nutrient": {"number": "208", "name": "Energy", "unitName": "kcal"}, "amount": 46}],
            }
        )
        juice_resp = self.client.post("/api/foods/external/import/", {"source_id": "555113"}, format="json")
        self.assertEqual(juice_resp.status_code, 201)
        self.assertEqual(juice_resp.data["food"]["category"], Food.Category.BEVERAGES)

    @patch("foods.usda.requests.get")
    def test_import_handles_concurrent_duplicate_race_safely(self, mock_get):
        existing = Food.objects.create(
            name="Rolled Oats",
            category=Food.Category.GRAINS,
            calories_kcal=389,
            source="USDA",
            source_id="777222",
        )
        mock_get.return_value = self._mock_response(
            json_data={
                "fdcId": 777222,
                "description": "Rolled Oats",
                "foodCategory": {"description": "Cereal Grains and Pasta"},
                "foodNutrients": [
                    {"nutrient": {"number": "208", "name": "Energy", "unitName": "kcal"}, "amount": 389}
                ],
            }
        )

        lookup_calls = 0

        def filter_side_effect(**kwargs):
            nonlocal lookup_calls
            if "normalized_name" in kwargs:
                qs = Mock()
                qs.exclude.return_value.exists.return_value = False
                return qs
            lookup_calls += 1
            qs = Mock()
            qs.first.return_value = existing if lookup_calls > 1 else None
            return qs

        with patch("foods.usda.Food.objects.filter", side_effect=filter_side_effect), patch(
            "foods.usda.Food.objects.create", side_effect=IntegrityError("duplicate race")
        ):
            food, created = import_usda_food("777222")

        self.assertFalse(created)
        self.assertEqual(food.id, existing.id)
        self.assertEqual(lookup_calls, 2)

    @patch("foods.usda.requests.get")
    def test_import_invalid_source_id_rejected(self, mock_get):
        for bad in ("", "   ", "abc", "-1", "0", "../admin"):
            resp = self.client.post("/api/foods/external/import/", {"source_id": bad}, format="json")
            self.assertEqual(resp.status_code, 400)
        self.assertEqual(self.client.post("/api/foods/external/import/", {}, format="json").status_code, 400)
        mock_get.assert_not_called()
