from django.contrib import admin
from django.urls import include, path

from profiles.views import GoalsView

from .health import health

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
    path("api/auth/", include("accounts.urls")),
    path("api/profile/", include("profiles.urls")),
    path("api/goals/", GoalsView.as_view(), name="goals"),
    path("api/dashboard/", include("analytics.urls")),
    path("api/foods/", include("foods.urls")),
    path("api/assistant/", include("assistant.urls")),
    path("api/meals/", include("meals.urls")),
    path("api/tracking/", include("tracking.urls")),
]
