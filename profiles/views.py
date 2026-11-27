from rest_framework.exceptions import NotFound
from rest_framework.generics import RetrieveUpdateAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import UserProfile
from .serializers import GoalsSerializer, ProfileSerializer
from .services import goals_for


class ProfileView(RetrieveUpdateAPIView):
    """GET, PUT (full update) and PATCH (partial update) for the signed-in user's own profile.

    There is no id in the URL: the profile is always looked up from request.user,
    so one user can never read or change another user's data."""

    serializer_class = ProfileSerializer
    http_method_names = ["get", "put", "patch", "head", "options"]

    def get_object(self):
        profile, _ = UserProfile.objects.select_related("user").get_or_create(user=self.request.user)
        return profile


class GoalsView(APIView):
    """GET /api/goals/ : the signed-in user's daily targets and how they were calculated."""

    def get(self, request):
        goals = goals_for(request.user)
        if goals is None:
            raise NotFound("Finish your profile to get daily targets.")
        return Response(GoalsSerializer(goals).data)
