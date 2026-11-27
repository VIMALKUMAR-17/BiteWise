"""Dashboard numbers, all computed from the database on request.
Every query is filtered by `user`, so one user can never see another's data."""
import calendar
from datetime import date, timedelta

from django.db.models import Count, Sum

from meals.models import NUTRIENTS, Meal, MealEntry
from profiles.models import UserProfile
from tracking.models import WaterIntake, WeightHistory


def num(value, places=1):
    """Decimal/None -> float for JSON (DRF would otherwise send Decimals as strings)."""
    return round(float(value or 0), places)


def empty_totals():
    return {**{n: 0.0 for n in NUTRIENTS}, "meal_count": 0}


def daily_totals(user, start: date, end: date) -> dict:
    """{date: {calories, protein_g, ..., meal_count}} for days that have entries. One query."""
    rows = (
        MealEntry.objects.filter(meal__user=user, meal__date__range=(start, end))
        .values("meal__date")
        .annotate(meal_count=Count("meal", distinct=True), **{f"total_{n}": Sum(n) for n in NUTRIENTS})
    )
    return {
        r["meal__date"]: {**{n: num(r[f"total_{n}"]) for n in NUTRIENTS}, "meal_count": r["meal_count"]}
        for r in rows
    }


def day_series(user, start: date, end: date) -> list:
    """One item per day from start to end, zero-filled where nothing was logged."""
    totals = daily_totals(user, start, end)
    days, d = [], start
    while d <= end:
        days.append({"date": d.isoformat(), **totals.get(d, empty_totals())})
        d += timedelta(days=1)
    return days


def goals_payload(goals):
    if goals is None:
        return None
    return {
        "calorie_target": goals.calorie_target, "protein_g": goals.protein_g, "carbs_g": goals.carbs_g,
        "fat_g": goals.fat_g, "fiber_g": goals.fiber_g, "water_ml": goals.water_ml,
    }


def remaining_payload(goals, consumed):
    """Target minus eaten. Negative means over the target."""
    if goals is None:
        return None
    return {
        "calories": num(goals.calorie_target - consumed["calories"]),
        "protein_g": num(goals.protein_g - consumed["protein_g"]),
        "carbs_g": num(goals.carbs_g - consumed["carbs_g"]),
        "fat_g": num(goals.fat_g - consumed["fat_g"]),
        "fiber_g": num(goals.fiber_g - consumed["fiber_g"]),
    }


def water_payload(user, day: date, goals):
    drunk = WaterIntake.objects.filter(user=user, date=day).aggregate(t=Sum("amount_ml"))["t"] or 0
    target = goals.water_ml if goals else None
    return {"consumed_ml": drunk, "target_ml": target, "remaining_ml": (target - drunk) if target is not None else None}


def recent_meals(user, limit=5):
    meals = (
        Meal.objects.filter(user=user)
        .prefetch_related("entries")
        .annotate(total_calories=Sum("entries__calories"), total_protein=Sum("entries__protein_g"))
        .order_by("-date", "-created_at")[:limit]
    )
    return [
        {
            "id": m.id, "date": m.date.isoformat(), "meal_type": m.meal_type,
            "eaten_at": m.eaten_at.strftime("%H:%M") if m.eaten_at else None,
            "calories": num(m.total_calories), "protein_g": num(m.total_protein),
            "foods": [e.food_name for e in m.entries.all()],
        }
        for m in meals
    ]


def weight_payload(user):
    """Start, current and target weight plus the history for a chart."""
    profile = UserProfile.objects.filter(user=user).first()
    entries = list(WeightHistory.objects.filter(user=user).order_by("date"))
    target = float(profile.target_weight_kg) if profile and profile.target_weight_kg is not None else None
    if entries:
        start, current = float(entries[0].weight_kg), float(entries[-1].weight_kg)
    elif profile and profile.current_weight_kg is not None:
        start = current = float(profile.current_weight_kg)
    else:
        return None
    progress = None
    if target is not None and start != target:
        progress = max(0.0, min(100.0, (start - current) / (start - target) * 100))
    return {
        "start_kg": start, "current_kg": current, "target_kg": target,
        "to_go_kg": round(target - current, 1) if target is not None else None,  # negative = still to lose
        "progress_percent": None if progress is None else round(progress),
        "history": [{"date": e.date.isoformat(), "weight_kg": float(e.weight_kg)} for e in entries[-60:]],
    }


def summarize(days):
    """Averages over days that actually have logged food (empty days do not drag the average down)."""
    logged = [d for d in days if d["meal_count"] > 0]
    n = len(logged)
    avg = (lambda key: round(sum(d[key] for d in logged) / n, 1)) if n else (lambda key: None)
    return {
        "days_logged": n, "total_days": len(days), "avg_calories": avg("calories"),
        "avg_protein_g": avg("protein_g"), "avg_carbs_g": avg("carbs_g"), "avg_fat_g": avg("fat_g"),
    }


def month_bounds(year: int, month: int):
    return date(year, month, 1), date(year, month, calendar.monthrange(year, month)[1])
