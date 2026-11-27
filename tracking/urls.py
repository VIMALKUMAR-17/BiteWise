
from django.urls import path

from .views import (
    WaterIntakeDetailView,
    WaterIntakeListCreateView,
    WeightHistoryDetailView,
    WeightHistoryView,
)

urlpatterns = [
    path("water/", WaterIntakeListCreateView.as_view(), name="water-list-create"),
    path("water/<int:pk>/", WaterIntakeDetailView.as_view(), name="water-detail"),

    path("weight/", WeightHistoryView.as_view(), name="weight-history"),
    path("weight/<int:pk>/", WeightHistoryDetailView.as_view(), name="weight-detail"),
]
