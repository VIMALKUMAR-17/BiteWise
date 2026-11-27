from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [
        ("assistant", "0001_foodanalysisreview"),
        ("meals", "0001_initial"),
    ]
    operations = [
        migrations.AddField(
            model_name="foodanalysisreview",
            name="diary_meal",
            field=models.OneToOneField(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="source_review", to="meals.meal"),
        ),
    ]
