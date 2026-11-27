from django.contrib import admin
from .models import Food


@admin.register(Food)
class FoodAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "calories_kcal", "protein_g", "carbohydrates_g", "fat_g", "is_active")
    list_filter = ("category", "is_active", "source")
    search_fields = ("name", "brand", "description", "source_id")
    ordering = ("name",)
