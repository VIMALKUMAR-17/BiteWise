from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from profiles.models import UserProfile
from profiles.services import goals_for, sync_goals

from .models import WaterIntake, WeightHistory
from .serializers import WaterIntakeSerializer, WeightHistorySerializer


def parse_date(raw, field="date", default=None):
    if not raw:
        return default or timezone.localdate()
    try:
        return timezone.datetime.strptime(raw, "%Y-%m-%d").date()
    except (TypeError, ValueError):
        raise ValidationError({field: "Use the format YYYY-MM-DD."})


class WaterIntakeListCreateView(APIView):
    """User-scoped water log. GET date summary; POST a water intake; DELETE an owned entry."""

    def get(self, request):
        day = parse_date(request.query_params.get("date"))
        rows = WaterIntake.objects.filter(user=request.user, date=day)
        entries = WaterIntakeSerializer(rows, many=True).data
        goals = goals_for(request.user)
        total = sum(row.amount_ml for row in rows)
        target = goals.water_ml if goals else None
        return Response({
            "date": day.isoformat(), "entries": entries, "total_ml": total,
            "target_ml": target,
            "remaining_ml": max(target - total, 0) if target is not None else None,
            "percentage": round(total / target * 100, 1) if target else None,
        })

    def post(self, request):
        serializer = WaterIntakeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        row = serializer.save(user=request.user)
        return Response(WaterIntakeSerializer(row).data, status=status.HTTP_201_CREATED)


class WaterIntakeDetailView(APIView):
    def delete(self, request, pk):
        row = WaterIntake.objects.filter(user=request.user, pk=pk).first()
        if row is None:
            return Response({"detail": "Water entry not found."}, status=status.HTTP_404_NOT_FOUND)
        row.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class WeightHistoryView(APIView):
    """List weigh-ins and upsert one weigh-in per date; latest entry syncs profile goals."""

    def get(self, request):
        end = parse_date(request.query_params.get("end"))
        start = parse_date(request.query_params.get("start"), default=end - timedelta(days=89))
        if start > end:
            raise ValidationError({"start": "Start date must be on or before end date."})
        if (end - start).days > 365:
            raise ValidationError({"end": "Choose a date range of 366 days or fewer."})
        rows = WeightHistory.objects.filter(user=request.user, date__range=(start, end)).order_by("date")
        profile = UserProfile.objects.filter(user=request.user).first()
        latest = WeightHistory.objects.filter(user=request.user).order_by("-date").first()
        target = profile.target_weight_kg if profile else None
        return Response({
            "start": start.isoformat(), "end": end.isoformat(),
            "entries": WeightHistorySerializer(rows, many=True).data,
            "current_weight_kg": str(latest.weight_kg) if latest else (str(profile.current_weight_kg) if profile and profile.current_weight_kg else None),
            "target_weight_kg": str(target) if target is not None else None,
        })

    @transaction.atomic
    def post(self, request):
        serializer = WeightHistorySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        day = serializer.validated_data.get("date") or timezone.localdate()
        weight = serializer.validated_data["weight_kg"]
        row, created = WeightHistory.objects.update_or_create(
            user=request.user, date=day, defaults={"weight_kg": weight}
        )
        latest = WeightHistory.objects.filter(user=request.user).order_by("-date").first()
        profile = UserProfile.objects.select_for_update().filter(user=request.user).first()
        if profile and latest and latest.pk == row.pk and profile.current_weight_kg != latest.weight_kg:
            profile.current_weight_kg = latest.weight_kg
            profile.save(update_fields=["current_weight_kg", "updated_at"])
            # Profile signals recalculate goals; this is a safe fallback for older installs.
            sync_goals(profile)
        return Response(WeightHistorySerializer(row).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class WeightHistoryDetailView(APIView):
    """Delete a weight entry and synchronize the user's current weight."""

    @transaction.atomic
    def delete(self, request, pk):
        row = WeightHistory.objects.filter(
            user=request.user,
            pk=pk
        ).first()

        if row is None:
            return Response(
                {"detail": "Weight entry not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        row.delete()
        latest = (
            WeightHistory.objects
            .filter(user=request.user)
            .order_by("-date")
            .first()
        )

        profile = (
            UserProfile.objects
            .select_for_update()
            .filter(user=request.user)
            .first()
        )

        if profile:
            if latest:
                profile.current_weight_kg = latest.weight_kg
            else:
                profile.current_weight_kg = None

            profile.save(update_fields=["current_weight_kg", "updated_at"])
            sync_goals(profile)

        return Response(status=status.HTTP_204_NO_CONTENT)
