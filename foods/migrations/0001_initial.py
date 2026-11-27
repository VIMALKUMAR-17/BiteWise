from django.db import migrations, models
import django.core.validators


class Migration(migrations.Migration):
    initial = True
    dependencies = []
    operations = [
        migrations.CreateModel(
            name="Food",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(db_index=True, max_length=160)),
                ("normalized_name", models.CharField(editable=False, max_length=160, unique=True)),
                ("category", models.CharField(choices=[("fruits", "Fruits"), ("vegetables", "Vegetables"), ("grains", "Grains"), ("dairy", "Dairy"), ("protein", "Protein"), ("nuts_seeds", "Nuts & seeds"), ("beverages", "Beverages"), ("other", "Other")], db_index=True, default="other", max_length=20)),
                ("brand", models.CharField(blank=True, max_length=120)),
                ("description", models.CharField(blank=True, max_length=255)),
                ("serving_size_g", models.DecimalField(decimal_places=2, default=100, max_digits=7, validators=[django.core.validators.MinValueValidator(0.01)])),
                ("calories_kcal", models.DecimalField(decimal_places=2, max_digits=8, validators=[django.core.validators.MinValueValidator(0)])),
                ("protein_g", models.DecimalField(decimal_places=2, default=0, max_digits=8, validators=[django.core.validators.MinValueValidator(0)])),
                ("carbohydrates_g", models.DecimalField(decimal_places=2, default=0, max_digits=8, validators=[django.core.validators.MinValueValidator(0)])),
                ("fat_g", models.DecimalField(decimal_places=2, default=0, max_digits=8, validators=[django.core.validators.MinValueValidator(0)])),
                ("fiber_g", models.DecimalField(decimal_places=2, default=0, max_digits=8, validators=[django.core.validators.MinValueValidator(0)])),
                ("source", models.CharField(blank=True, default="BiteWise", max_length=40)),
                ("source_id", models.CharField(blank=True, max_length=80)),
                ("is_active", models.BooleanField(db_index=True, default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ["name"]},
        ),
        migrations.AddIndex(
            model_name="food",
            index=models.Index(fields=["category", "is_active"], name="foods_food_categor_0b4a9e_idx"),
        ),
    ]
