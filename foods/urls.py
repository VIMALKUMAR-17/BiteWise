from django.urls import path
from .views import (
    FoodCategoryListView,
    FoodDetailView,
    FoodListView,
    FoodNutritionView,
    USDAFoodImportView,
    USDAFoodSearchView,
)

urlpatterns = [
    path("", FoodListView.as_view(), name="food-list"),
    path("categories/", FoodCategoryListView.as_view(), name="food-categories"),
    path("external/search/", USDAFoodSearchView.as_view(), name="food-external-search"),
    path("external/import/", USDAFoodImportView.as_view(), name="food-external-import"),
    path("<int:pk>/", FoodDetailView.as_view(), name="food-detail"),
    path("<int:pk>/nutrition/", FoodNutritionView.as_view(), name="food-nutrition"),
]
