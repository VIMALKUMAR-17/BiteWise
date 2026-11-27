from django.contrib import admin

from .models import Meal, MealEntry


class MealEntryInline(admin.TabularInline):
    model = MealEntry
    extra = 1


@admin.register(Meal)
class MealAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "meal_type", "eaten_at")
    list_filter = ("meal_type", "date")
    search_fields = ("user__email",)
    inlines = [MealEntryInline]
