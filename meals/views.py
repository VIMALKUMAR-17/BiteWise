from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from assistant.models import FoodAnalysisReview
from .models import Meal, MealEntry
from .serializers import MealCreateSerializer, MealSerializer


class MealListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Meal.objects.filter(
            user=request.user
        ).prefetch_related("entries")

        day = request.query_params.get("date")
        start = request.query_params.get("start")
        end = request.query_params.get("end")

        date_field = serializers.DateField()

        if day:
            day = date_field.run_validation(day)
            qs = qs.filter(date=day)

        elif start and end:
            start = date_field.run_validation(start)
            end = date_field.run_validation(end)
            qs = qs.filter(date__range=(start, end))

        elif start:
            start = date_field.run_validation(start)
            qs = qs.filter(date__gte=start)

        elif end:
            end = date_field.run_validation(end)
            qs = qs.filter(date__lte=end)

        return Response(MealSerializer(qs, many=True).data)

    def post(self, request):
        serializer = MealCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        meal = serializer.save()
        return Response(MealSerializer(meal).data, status=status.HTTP_201_CREATED)


class MealDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, pk):
        return get_object_or_404(Meal.objects.prefetch_related("entries"), pk=pk, user=request.user)

    def get(self, request, pk):
        return Response(MealSerializer(self.get_object(request, pk)).data)

    def patch(self, request, pk):
        meal = self.get_object(request, pk)
        allowed = {"meal_type", "date", "eaten_at"}
        if set(request.data) - allowed:
            raise serializers.ValidationError("Only meal_type, date and eaten_at can be edited here.")
        serializer = MealSerializer(meal, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(MealSerializer(meal).data)

    def delete(self, request, pk):
        meal = self.get_object(request, pk)
        meal.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class LogConfirmedReviewSerializer(serializers.Serializer):
    review_id = serializers.IntegerField(min_value=1)
    meal_type = serializers.ChoiceField(choices=Meal.MealType.choices)
    date = serializers.DateField(required=False)


class LogConfirmedReviewView(APIView):
    """Convert a user's Phase 6 confirmed review into a diary meal exactly once."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        payload = LogConfirmedReviewSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        review = get_object_or_404(FoodAnalysisReview, pk=payload.validated_data["review_id"], user=request.user)
        with transaction.atomic():
            review = FoodAnalysisReview.objects.select_for_update().get(pk=review.pk)
            if review.diary_meal_id:
                return Response({"detail": "This analysis has already been added to your diary.", "meal": MealSerializer(review.diary_meal).data}, status=status.HTTP_200_OK)
            if not review.items:
                raise serializers.ValidationError({"review_id": "This review has no food items."})
            meal_kwargs = {"user": request.user, "meal_type": payload.validated_data["meal_type"]}
            if payload.validated_data.get("date"):
                meal_kwargs["date"] = payload.validated_data["date"]
            meal = Meal.objects.create(**meal_kwargs)
            for item in review.items:
                quantity = Decimal(str(item["quantity_g"]))
                MealEntry.objects.create(
                    meal=meal, food_name=item["food_name"], quantity_g=quantity,
                    calories=Decimal(str(item.get("calories_kcal", 0))).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP),
                    protein_g=Decimal(str(item.get("protein_g", 0))).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP),
                    carbs_g=Decimal(str(item.get("carbohydrates_g", 0))).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP),
                    fat_g=Decimal(str(item.get("fat_g", 0))).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP),
                    fiber_g=Decimal(str(item.get("fiber_g", 0))).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP),
                    source=MealEntry.Source.MANUAL, is_estimate=True,
                )
            review.diary_meal = meal
            review.save(update_fields=["diary_meal"])
        return Response({"detail": "Meal added to your diary.", "meal": MealSerializer(meal).data}, status=status.HTTP_201_CREATED)
