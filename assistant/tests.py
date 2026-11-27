from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from foods.models import Food
from .models import FoodAnalysisReview


class FoodAnalysisReviewTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(email="review@example.test", password="StrongPass123!", full_name="Review User")
        self.food = Food.objects.create(
            name="Banana", category=Food.Category.FRUITS, calories_kcal=89,
            protein_g=1.1, carbohydrates_g=22.8, fat_g=0.3, fiber_g=2.6,
            source="Test catalog",
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_confirmed_review_uses_server_catalog_values(self):
        response = self.client.post("/api/assistant/reviews/", {
            "meal_description": "Breakfast",
            "items": [{"food_id": self.food.pk, "ai_name": "banana", "quantity_g": "150", "confidence": 0.92}],
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "confirmed")
        self.assertFalse(response.data["diary_saved"])
        self.assertEqual(response.data["totals"]["calories_kcal"], "133.50")
        self.assertEqual(FoodAnalysisReview.objects.filter(user=self.user).count(), 1)

    def test_rejects_inactive_or_unknown_food(self):
        response = self.client.post("/api/assistant/reviews/", {
            "items": [{"food_id": 999999, "quantity_g": "100"}],
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(FoodAnalysisReview.objects.count(), 0)

    def test_requires_authentication(self):
        self.client.force_authenticate(user=None)
        response = self.client.post("/api/assistant/reviews/", {
            "items": [{"food_id": self.food.pk, "quantity_g": "100"}],
        }, format="json")
        self.assertEqual(response.status_code, 401)

from unittest.mock import patch
from .models import AssistantConversation, AssistantMessage


class AssistantChatTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(email="chat@example.test", password="StrongPass123!", full_name="Chat User")
        self.other = get_user_model().objects.create_user(email="other-chat@example.test", password="StrongPass123!", full_name="Other User")
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    @patch("assistant.chat.generate_assistant_reply", return_value="Try adding a protein source to breakfast.")
    def test_chat_creates_private_persisted_conversation(self, mocked_reply):
        response = self.client.post("/api/assistant/chat/", {"message": "What can I eat for breakfast?"}, format="json")
        self.assertEqual(response.status_code, 201)
        conversation = AssistantConversation.objects.get(pk=response.data["conversation_id"])
        self.assertEqual(conversation.user, self.user)
        self.assertEqual(conversation.messages.count(), 2)
        self.assertEqual(response.data["assistant_message"]["content"], "Try adding a protein source to breakfast.")
        mocked_reply.assert_called_once()

    @patch("assistant.chat.generate_assistant_reply", return_value="A balanced meal includes varied foods.")
    def test_follow_up_uses_same_conversation(self, mocked_reply):
        first = self.client.post("/api/assistant/chat/", {"message": "Hello"}, format="json")
        second = self.client.post("/api/assistant/chat/", {
            "message": "Can you explain?", "conversation_id": first.data["conversation_id"],
        }, format="json")
        self.assertEqual(second.status_code, 201)
        self.assertEqual(AssistantMessage.objects.filter(conversation_id=first.data["conversation_id"]).count(), 4)
        history = mocked_reply.call_args.args[1]

        self.assertTrue(
            any(message["content"] == "Hello" for message in history)
        )
        self.assertEqual(mocked_reply.call_args.args[2], "Can you explain?")

    def test_cannot_read_or_delete_another_users_conversation(self):
        conversation = AssistantConversation.objects.create(user=self.other, title="Private")
        self.assertEqual(self.client.get(f"/api/assistant/conversations/{conversation.pk}/").status_code, 404)
        self.assertEqual(self.client.delete(f"/api/assistant/conversations/{conversation.pk}/").status_code, 404)
        self.assertTrue(AssistantConversation.objects.filter(pk=conversation.pk).exists())

    def test_rejects_blank_or_oversized_message(self):
        blank = self.client.post("/api/assistant/chat/", {"message": "  "}, format="json")
        oversized = self.client.post("/api/assistant/chat/", {"message": "x" * 2001}, format="json")
        self.assertEqual(blank.status_code, 400)
        self.assertEqual(oversized.status_code, 400)
