from django.urls import path
from .views import LogConfirmedReviewView, MealDetailView, MealListCreateView

urlpatterns = [
    path("", MealListCreateView.as_view(), name="meal-list-create"),
    path("from-review/", LogConfirmedReviewView.as_view(), name="meal-from-review"),
    path("<int:pk>/", MealDetailView.as_view(), name="meal-detail"),
]
