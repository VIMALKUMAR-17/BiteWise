
"""
Health check used to verify the whole stack (browser -> Django -> PostgreSQL).

It is public (no login) but exposes only booleans/versions, never secrets.
"""
from django.conf import settings
from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    db = {"connected": False, "engine": "postgresql", "version": None}

    try:
        with connection.cursor() as cur:
            cur.execute("SELECT version();")
            db["version"] = cur.fetchone()[0].split(",")[0]
            db["connected"] = True
    except Exception:
        db["error"] = (
            "Database connection failed. Check database settings."
        )

    provider = settings.AI_PROVIDER.strip().lower()

    scanner_configured = (
        bool(settings.GEMINI_API_KEY) if provider == "gemini"
        else bool(settings.GROQ_API_KEY) if provider == "groq"
        else False
    )

    services = {
        "ai_provider": provider,
        "scanner_configured": scanner_configured,
               "assistant_configured": (
            bool(settings.GEMINI_API_KEY)
            if provider == "gemini"
            else bool(settings.GROQ_API_KEY)
            if provider == "groq"
            else False
        ),
        "usda_configured": bool(settings.USDA_API_KEY),
    }

    ok = db["connected"]

    return Response(
        {
            "status": "ok" if ok else "degraded",
            "app": "BiteWise",
            "database": db,
            "services": services,
        },
        status=200 if ok else 503,
    )
