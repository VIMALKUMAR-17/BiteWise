from django.urls import path

from .views import InsightsView, MonthlyView, TodayView, WeeklyView

urlpatterns = [
    path("today/", TodayView.as_view(), name="dashboard-today"),
    path("weekly/", WeeklyView.as_view(), name="dashboard-weekly"),
    path("monthly/", MonthlyView.as_view(), name="dashboard-monthly"),
    path("insights/", InsightsView.as_view(), name="dashboard-insights"),
]
