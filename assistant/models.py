from django.conf import settings
from django.db import models


class FoodAnalysisReview(models.Model):
    """A user-confirmed nutrition review, kept separate from diary meal logging."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="food_analysis_reviews")
    meal_description = models.CharField(max_length=500, blank=True)
    items = models.JSONField(default=list)
    totals = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    diary_meal = models.OneToOneField("meals.Meal", on_delete=models.SET_NULL, null=True, blank=True, related_name="source_review")

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Food analysis review #{self.pk} for {self.user}"


class AssistantConversation(models.Model):
    """A private chat thread owned by one BiteWise user."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assistant_conversations")
    title = models.CharField(max_length=80, default="Nutrition chat")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        indexes = [models.Index(fields=["user", "-updated_at"], name="assistant_conv_user_upd_idx")]

    def __str__(self):
        return f"Nutrition chat #{self.pk} for {self.user}"


class AssistantMessage(models.Model):
    class Role(models.TextChoices):
        USER = "user", "User"
        ASSISTANT = "assistant", "Assistant"

    conversation = models.ForeignKey(AssistantConversation, on_delete=models.CASCADE, related_name="messages")
    role = models.CharField(max_length=10, choices=Role.choices)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        indexes = [models.Index(fields=["conversation", "created_at"], name="assistant_msg_conv_created_idx")]

    def __str__(self):
        return f"{self.role} message in conversation #{self.conversation_id}"
