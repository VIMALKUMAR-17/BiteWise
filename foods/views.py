from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination

from .models import Food
from .serializers import (
    FoodSerializer,
    NutritionCalculationSerializer,
    USDAFoodImportSerializer,
    USDAFoodSearchQuerySerializer,
)
from .usda import USDAServiceError, import_usda_food, search_usda_foods


class FoodPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class FoodListView(generics.ListAPIView):
    serializer_class = FoodSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = FoodPagination

    def get_queryset(self):
        queryset = Food.objects.filter(is_active=True)
        query = self.request.query_params.get("q", "").strip()
        category = self.request.query_params.get("category", "").strip()
        if query:
            queryset = queryset.filter(Q(name__icontains=query) | Q(brand__icontains=query) | Q(description__icontains=query))
        if category:
            valid_categories = {choice[0] for choice in Food.Category.choices}
            if category not in valid_categories:
                return queryset.none()
            queryset = queryset.filter(category=category)
        return queryset


class FoodCategoryListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        categories = []
        for value, label in Food.Category.choices:
            count = Food.objects.filter(is_active=True, category=value).count()
            if count:
                categories.append({"value": value, "label": label, "count": count})
        return Response(categories)


class FoodDetailView(generics.RetrieveAPIView):
    serializer_class = FoodSerializer
    permission_classes = [IsAuthenticated]
    queryset = Food.objects.filter(is_active=True)


class FoodNutritionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        food = get_object_or_404(Food, pk=pk, is_active=True)
        serializer = NutritionCalculationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.calculate(food))


class USDAFoodSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        raw_params = {
            "q": request.query_params.get("q", ""),
        }
        if "page_size" in request.query_params and request.query_params.get("page_size") != "":
            raw_params["page_size"] = request.query_params.get("page_size")

        serializer = USDAFoodSearchQuerySerializer(data=raw_params)
        serializer.is_valid(raise_exception=True)

        try:
            results = search_usda_foods(
                serializer.validated_data["q"],
                page_size=serializer.validated_data["page_size"],
            )
        except USDAServiceError as exc:
            return Response({"detail": str(exc)}, status=exc.status_code)

        return Response({"results": results})


class USDAFoodImportView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = USDAFoodImportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            food, created = import_usda_food(serializer.validated_data["source_id"])
        except USDAServiceError as exc:
            return Response({"detail": str(exc)}, status=exc.status_code)

        return Response(
            {
                "food": FoodSerializer(food).data,
                "created": created,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
