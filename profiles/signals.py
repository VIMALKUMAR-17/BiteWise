from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import UserProfile
from .services import record_weight, sync_goals


@receiver(post_save, sender=UserProfile)
def keep_goals_and_weight_in_sync(sender, instance, **kwargs):
    """Whenever a profile is saved (API or admin), refresh targets and weight history."""
    sync_goals(instance)
    record_weight(instance)
