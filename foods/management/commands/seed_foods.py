from django.core.management.base import BaseCommand
from foods.models import Food

# Values are illustrative reference values per 100 g, not medical advice.
FOODS = [
    ("Apple", "fruits", 52, 0.3, 13.8, 0.2, 2.4),
    ("Banana", "fruits", 89, 1.1, 22.8, 0.3, 2.6),
    ("Orange", "fruits", 47, 0.9, 11.8, 0.1, 2.4),
    ("Mango", "fruits", 60, 0.8, 15.0, 0.4, 1.6),
    ("Papaya", "fruits", 43, 0.5, 10.8, 0.3, 1.7),
    ("Spinach", "vegetables", 23, 2.9, 3.6, 0.4, 2.2),
    ("Broccoli", "vegetables", 34, 2.8, 6.6, 0.4, 2.6),
    ("Carrot", "vegetables", 41, 0.9, 9.6, 0.2, 2.8),
    ("Tomato", "vegetables", 18, 0.9, 3.9, 0.2, 1.2),
    ("Potato, boiled", "vegetables", 87, 1.9, 20.1, 0.1, 1.8),
    ("White rice, cooked", "grains", 130, 2.7, 28.2, 0.3, 0.4),
    ("Brown rice, cooked", "grains", 123, 2.7, 25.6, 1.0, 1.6),
    ("Oats, dry", "grains", 389, 16.9, 66.3, 6.9, 10.6),
    ("Whole wheat bread", "grains", 247, 13.0, 41.0, 4.2, 7.0),
    ("Whole wheat roti", "grains", 297, 9.0, 52.0, 7.5, 7.0),
    ("Milk, whole", "dairy", 61, 3.2, 4.8, 3.3, 0.0),
    ("Plain yogurt", "dairy", 61, 3.5, 4.7, 3.3, 0.0),
    ("Paneer", "dairy", 265, 18.3, 1.2, 20.8, 0.0),
    ("Egg, whole", "protein", 143, 12.6, 0.7, 9.5, 0.0),
    ("Chicken breast, cooked", "protein", 165, 31.0, 0.0, 3.6, 0.0),
    ("Salmon, cooked", "protein", 206, 22.1, 0.0, 12.4, 0.0),
    ("Tofu", "protein", 76, 8.1, 1.9, 4.8, 0.3),
    ("Lentils, cooked", "protein", 116, 9.0, 20.1, 0.4, 7.9),
    ("Chickpeas, cooked", "protein", 164, 8.9, 27.4, 2.6, 7.6),
    ("Almonds", "nuts_seeds", 579, 21.2, 21.6, 49.9, 12.5),
    ("Peanuts", "nuts_seeds", 567, 25.8, 16.1, 49.2, 8.5),
    ("Chia seeds", "nuts_seeds", 486, 16.5, 42.1, 30.7, 34.4),
    ("Coconut water", "beverages", 19, 0.7, 3.7, 0.2, 1.1),
    ("Orange juice, unsweetened", "beverages", 45, 0.7, 10.4, 0.2, 0.2),
]


class Command(BaseCommand):
    help = "Load the starter BiteWise food catalog (nutrition values per 100 g)."

    def handle(self, *args, **options):
        created = updated = 0
        for name, category, kcal, protein, carbs, fat, fiber in FOODS:
            _, was_created = Food.objects.update_or_create(
                normalized_name=" ".join(name.casefold().split()),
                defaults={
                    "name": name, "category": category, "serving_size_g": 100,
                    "calories_kcal": kcal, "protein_g": protein,
                    "carbohydrates_g": carbs, "fat_g": fat, "fiber_g": fiber,
                    "source": "BiteWise starter catalog", "is_active": True,
                },
            )
            created += int(was_created)
            updated += int(not was_created)
        self.stdout.write(self.style.SUCCESS(f"Food catalog ready: {created} created, {updated} updated."))
