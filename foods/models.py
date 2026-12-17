
from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models


class Food(models.Model):
    """A reusable food record with nutrition values normalized per 100 g."""

    class Category(models.TextChoices):
        FRUITS = "fruits", "Fruits"
        VEGETABLES = "vegetables", "Vegetables"
        GRAINS = "grains", "Grains"
        DAIRY = "dairy", "Dairy"
        PROTEIN = "protein", "Protein"
        NUTS_SEEDS = "nuts_seeds", "Nuts & seeds"
        BEVERAGES = "beverages", "Beverages"
        OTHER = "other", "Other"

    name = models.CharField(max_length=160, db_index=True)
    normalized_name = models.CharField(
        max_length=160,
        unique=True,
        editable=False,
    )
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.OTHER,
        db_index=True,
    )
    brand = models.CharField(max_length=120, blank=True)
    description = models.CharField(max_length=255, blank=True)

    serving_size_g = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        default=100,
        validators=[MinValueValidator(Decimal("0.01"))],
    )

    calories_kcal = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    protein_g = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    carbohydrates_g = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    fat_g = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    fiber_g = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    sugar_g = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    sodium_mg = models.DecimalField(
        max_digits=9,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )

    source = models.CharField(max_length=40, default="BiteWise", blank=True)
    source_id = models.CharField(max_length=80, blank=True, db_index=True)

    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["category", "is_active"]),
        ]

    def save(self, *args, **kwargs):
        self.normalized_name = " ".join(self.name.casefold().split())
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name
