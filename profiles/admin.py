from django.contrib import admin

from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "age", "gender", "current_weight_kg", "target_weight_kg", "fitness_goal")
    search_fields = ("user__email", "user__full_name")
