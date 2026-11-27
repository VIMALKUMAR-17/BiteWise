from django.urls import path
from .views import FoodCategoryListView, FoodDetailView, FoodListView, FoodNutritionView

urlpatterns = [
    path("", FoodListView.as_view(), name="food-list"),
    path("categories/", FoodCategoryListView.as_view(), name="food-categories"),
    path("<int:pk>/", FoodDetailView.as_view(), name="food-detail"),
    path("<int:pk>/nutrition/", FoodNutritionView.as_view(), name="food-nutrition"),
]
