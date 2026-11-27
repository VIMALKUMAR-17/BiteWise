from django.contrib import admin

from .models import WaterIntake, WeightHistory


@admin.register(WaterIntake)
class WaterIntakeAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "amount_ml")
    list_filter = ("date",)
    search_fields = ("user__email",)


@admin.register(WeightHistory)
class WeightHistoryAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "weight_kg")
    search_fields = ("user__email",)
