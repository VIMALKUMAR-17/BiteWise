from django.contrib import admin
from .models import FoodAnalysisReview


@admin.register(FoodAnalysisReview)
class FoodAnalysisReviewAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "created_at")
    list_filter = ("created_at",)
    search_fields = ("user__email", "meal_description")
    readonly_fields = ("user", "meal_description", "items", "totals", "created_at")
