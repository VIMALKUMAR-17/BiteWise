from datetime import timedelta

from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from meals.models import Meal, MealEntry
from profiles.services import goals_for

from . import services as s


def parse_date_param(request, name, default):
    raw = request.query_params.get(name)
    if not raw:
        return default
    try:
        return s.date.fromisoformat(raw)
    except ValueError:
        raise ValidationError({name: "Use the format YYYY-MM-DD."})


class TodayView(APIView):
    """GET /api/dashboard/today/?date=YYYY-MM-DD (date defaults to today)."""

    def get(self, request):
        day = parse_date_param(request, "date", timezone.localdate())
        goals = goals_for(request.user)
        consumed = s.daily_totals(request.user, day, day).get(day, s.empty_totals())
        return Response(
            {
                "date": day.isoformat(),
                "goals": s.goals_payload(goals),
                "consumed": {k: v for k, v in consumed.items() if k != "meal_count"},
                "remaining": s.remaining_payload(goals, consumed),
                "meal_count": consumed["meal_count"],
                "water": s.water_payload(request.user, day, goals),
                "recent_meals": s.recent_meals(request.user),
                "weight": s.weight_payload(request.user),
            }
        )


class WeeklyView(APIView):
    """GET /api/dashboard/weekly/?end=YYYY-MM-DD: the 7 days ending on end."""

    def get(self, request):
        end = parse_date_param(request, "end", timezone.localdate())
        start = end - timedelta(days=6)
        days = s.day_series(request.user, start, end)
        goals = goals_for(request.user)
        return Response(
            {
                "start": start.isoformat(), "end": end.isoformat(),
                "calorie_target": goals.calorie_target if goals else None,
                "days": days, "summary": s.summarize(days),
            }
        )


class MonthlyView(APIView):
    """GET /api/dashboard/monthly/?month=YYYY-MM: every day of a calendar month."""

    def get(self, request):
        raw = request.query_params.get("month")
        today = timezone.localdate()
        if raw:
            try:
                year_s, month_s = raw.split("-")
                year, month = int(year_s), int(month_s)
                if not (1 <= month <= 12 and 1900 <= year <= 2200):
                    raise ValueError
            except ValueError:
                raise ValidationError({"month": "Use the format YYYY-MM."})
        else:
            year, month = today.year, today.month
        start, end = s.month_bounds(year, month)
        days = s.day_series(request.user, start, end)
        goals = goals_for(request.user)
        return Response(
            {
                "month": f"{year:04d}-{month:02d}",
                "calorie_target": goals.calorie_target if goals else None,
                "days": days, "summary": s.summarize(days),
            }
        )


class InsightsView(APIView):
    """GET /api/dashboard/insights/?start=YYYY-MM-DD&end=YYYY-MM-DD.

    Provides user-scoped nutrition trends, meal-type breakdown and frequently logged foods.
    The default window is the last 30 days; maximum window is 366 days.
    """

    def get(self, request):
        end = parse_date_param(request, "end", timezone.localdate())
        start = parse_date_param(request, "start", end - timedelta(days=29))
        if start > end:
            raise ValidationError({"start": "Start date must be on or before end date."})
        if (end - start).days > 365:
            raise ValidationError({"end": "Choose a date range of 366 days or fewer."})

        user = request.user
        days = s.day_series(user, start, end)
        summary = s.summarize(days)
        goals = goals_for(user)
        logged_days = [day for day in days if day["meal_count"] > 0]
        target = goals.calorie_target if goals else None
        target_days = sum(1 for day in logged_days if target and day["calories"] <= target)

        meal_rows = (
            Meal.objects.filter(user=user, date__range=(start, end))
            .values("meal_type")
            .annotate(
                meal_count=Count("id", distinct=True),
                calories=Sum("entries__calories"),
                protein_g=Sum("entries__protein_g"),
                carbs_g=Sum("entries__carbs_g"),
                fat_g=Sum("entries__fat_g"),
            )
            .order_by("meal_type")
        )
        meal_breakdown = [
            {
                "meal_type": row["meal_type"],
                "meal_count": row["meal_count"],
                "calories": s.num(row["calories"]),
                "protein_g": s.num(row["protein_g"]),
                "carbs_g": s.num(row["carbs_g"]),
                "fat_g": s.num(row["fat_g"]),
            }
            for row in meal_rows
        ]

        food_rows = (
            MealEntry.objects.filter(meal__user=user, meal__date__range=(start, end))
            .values("food_name")
            .annotate(times_logged=Count("id"), calories=Sum("calories"), quantity_g=Sum("quantity_g"))
            .order_by("-times_logged", "food_name")[:8]
        )
        top_foods = [
            {"food_name": row["food_name"], "times_logged": row["times_logged"],
             "calories": s.num(row["calories"]), "quantity_g": s.num(row["quantity_g"])}
            for row in food_rows
        ]

        nutrient_totals = {
            key: round(sum(day[key] for day in logged_days), 1)
            for key in ("calories", "protein_g", "carbs_g", "fat_g", "fiber_g")
        }
        return Response({
            "start": start.isoformat(), "end": end.isoformat(),
            "calorie_target": target,
            "days": days,
            "summary": summary,
            "nutrient_totals": nutrient_totals,
            "target_adherence": {
                "days_logged": len(logged_days),
                "days_at_or_below_calorie_target": target_days,
                "percentage": round(target_days / len(logged_days) * 100, 1) if logged_days and target else None,
            },
            "meal_breakdown": meal_breakdown,
            "top_foods": top_foods,
        })
