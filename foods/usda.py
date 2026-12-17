"""Client and nutrient mapping helpers for USDA FoodData Central."""

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import logging
import re

from django.conf import settings
from django.db import IntegrityError, transaction
import requests

from .models import Food

logger = logging.getLogger(__name__)

USDA_TIMEOUT_SECONDS = 10
MIN_PAGE_SIZE = 1
DEFAULT_PAGE_SIZE = 6
MAX_PAGE_SIZE = 25
MAX_QUERY_LENGTH = 200
MAX_FDC_ID_LENGTH = 20

KCAL_PER_KJ = Decimal("4.184")
TWO_PLACES = Decimal("0.01")
ZERO = Decimal("0.00")

# USDA FoodData Central nutrient numbers mapped to BiteWise fields.
# Energy prefers 208 (kcal) and falls back to Atwater kcal (957, 958) or kJ (268).
ENERGY_PRIORITY_NUMBERS = ("208", "957", "958")
SUGAR_NUMBERS = ("269", "269.3")


class USDAServiceError(Exception):
    """Sanitized USDA integration failure safe to surface as an API error."""

    def __init__(self, message, status_code=502):
        super().__init__(message)
        self.status_code = status_code


def _to_decimal(value):
    """Convert raw numeric value into a finite non-negative Decimal, or None."""
    if value is None or isinstance(value, bool):
        return None
    try:
        dec = Decimal(str(value).strip())
    except (InvalidOperation, ValueError, TypeError):
        return None
    if not dec.is_finite() or dec < 0:
        return None
    return dec


def _round_decimal(value):
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def _truncate(text, max_length):
    clean = " ".join(str(text or "").split())
    if len(clean) <= max_length:
        return clean
    return clean[: max_length - 1].rstrip() + "…"


def _extract_nutrient_entry(raw_entry):
    """Normalize search-style and detail-style USDA nutrient objects."""
    if not isinstance(raw_entry, dict):
        return None
    nested = raw_entry.get("nutrient")
    if isinstance(nested, dict):
        number = str(nested.get("number") or "").strip()
        name = str(nested.get("name") or "").strip()
        unit = str(nested.get("unitName") or "").strip()
        raw_val = raw_entry.get("amount")
    else:
        number = str(raw_entry.get("nutrientNumber") or "").strip()
        name = str(raw_entry.get("nutrientName") or "").strip()
        unit = str(raw_entry.get("unitName") or "").strip()
        raw_val = raw_entry.get("value")
        if raw_val is None:
            raw_val = raw_entry.get("amount")

    val = _to_decimal(raw_val)
    if val is None:
        return None
    return {
        "number": number,
        "name": name.casefold(),
        "unit": unit.casefold(),
        "value": val,
    }


def _extract_energy_kcal(entries):
    """Resolve kcal from USDA nutrient entries, guarding against raw kJ mix-ups."""
    by_number = {}
    kcal_by_name = None
    kj_fallback = None

    for entry in entries:
        num = entry["number"]
        name = entry["name"]
        unit = entry["unit"]
        val = entry["value"]

        if num == "268" or (unit == "kj" and "energy" in name):
            if kj_fallback is None:
                kj_fallback = val / KCAL_PER_KJ
            continue

        if num in ENERGY_PRIORITY_NUMBERS:
            if unit in ("", "kcal"):
                by_number.setdefault(num, val)
            continue

        if "energy" in name and unit == "kcal" and kcal_by_name is None:
            kcal_by_name = val

    for num in ENERGY_PRIORITY_NUMBERS:
        if num in by_number:
            return by_number[num]
    if kcal_by_name is not None:
        return kcal_by_name
    if kj_fallback is not None:
        return kj_fallback
    return ZERO


def _pick_nutrient(entries, numbers, name_tokens, target_unit="g"):
    """Pick first matching nutrient by priority number, then by lowercase name tokens."""
    by_number = {}
    name_match = None

    for entry in entries:
        num = entry["number"]
        name = entry["name"]
        unit = entry["unit"]
        val = entry["value"]

        if target_unit == "mg" and unit == "g":
            val = val * Decimal("1000")
        elif target_unit == "g" and unit == "mg":
            val = val / Decimal("1000")

        if num in numbers and num not in by_number:
            by_number[num] = val
        elif name_match is None and any(token in name for token in name_tokens):
            name_match = val

    for num in numbers:
        if num in by_number:
            return by_number[num]
    return name_match if name_match is not None else ZERO


def _extract_label_nutrients_per_100g(payload):
    """Fallback for branded FDC records missing foodNutrients amounts."""
    label = payload.get("labelNutrients")
    serving_size = _to_decimal(payload.get("servingSize"))
    serving_unit = str(payload.get("servingSizeUnit") or "").strip().casefold()

    if not isinstance(label, dict) or not serving_size or serving_size <= 0:
        return None
    if serving_unit and serving_unit not in ("g", "grm", "gm", "ml"):
        return None

    scale = Decimal("100") / serving_size

    def read_label(key, multiplier=Decimal("1")):
        node = label.get(key)
        if not isinstance(node, dict):
            return ZERO
        val = _to_decimal(node.get("value"))
        if val is None:
            return ZERO
        return val * scale * multiplier

    calories = read_label("calories")
    protein = read_label("protein")
    carbs = read_label("carbohydrates")
    fat = read_label("fat")
    fiber = read_label("fiber")
    sugar = read_label("sugars")
    # Branded labelNutrients sodium is reported in mg per serving.
    sodium = read_label("sodium")

    if not any((calories, protein, carbs, fat, fiber, sugar, sodium)):
        return None

    return {
        "calories_kcal": _round_decimal(calories),
        "protein_g": _round_decimal(protein),
        "carbohydrates_g": _round_decimal(carbs),
        "fat_g": _round_decimal(fat),
        "fiber_g": _round_decimal(fiber),
        "sugar_g": _round_decimal(sugar),
        "sodium_mg": _round_decimal(sodium),
    }


def extract_nutrients(payload):
    """Map USDA nutrient objects into non-negative rounded Decimals."""
    raw_list = payload.get("foodNutrients")
    entries = []
    if isinstance(raw_list, list):
        for raw in raw_list:
            parsed = _extract_nutrient_entry(raw)
            if parsed is not None:
                entries.append(parsed)

    if not entries:
        label_fallback = _extract_label_nutrients_per_100g(payload)
        if label_fallback is not None:
            return label_fallback

    return {
        "calories_kcal": _round_decimal(_extract_energy_kcal(entries)),
        "protein_g": _round_decimal(_pick_nutrient(entries, ("203",), ("protein",))),
        "carbohydrates_g": _round_decimal(
            _pick_nutrient(entries, ("205",), ("carbohydrate",))
        ),
        "fat_g": _round_decimal(
            _pick_nutrient(entries, ("204",), ("total lipid", "total fat"))
        ),
        "fiber_g": _round_decimal(
            _pick_nutrient(entries, ("291",), ("fiber, total dietary", "dietary fiber"))
        ),
        "sugar_g": _round_decimal(
            _pick_nutrient(entries, SUGAR_NUMBERS, ("total sugars", "sugars, total"))
        ),
        "sodium_mg": _round_decimal(
            _pick_nutrient(entries, ("307",), ("sodium, na", "sodium"), target_unit="mg")
        ),
    }


def _extract_category_text(payload):
    category = payload.get("foodCategory")
    if isinstance(category, dict):
        cat_desc = category.get("description") or ""
    else:
        cat_desc = category or ""

    branded_cat = payload.get("brandedFoodCategory") or ""
    wweia = payload.get("wweiaFoodCategory")
    wweia_desc = wweia.get("wweiaFoodCategoryDescription") if isinstance(wweia, dict) else ""

    return " ".join(
        str(part).strip() for part in (cat_desc, branded_cat, wweia_desc) if part
    )


def map_usda_category(payload):
    """Map USDA food description and category metadata to closest Food.Category."""
    name_text = str(payload.get("description") or "").casefold()
    category_text = _extract_category_text(payload).casefold()

    # Check strong food-name signals first (handles USDA composite groups like
    # "Fruits and Fruit Juices" and "Dairy and Egg Products"), then category metadata.
    rules = [
        (
            Food.Category.BEVERAGES,
            ("beverage", "drink", "coffee", "tea", "juice", "soda", "smoothie", "milkshake"),
        ),
        (
            Food.Category.NUTS_SEEDS,
            ("nut", "nuts", "seed", "seeds", "almond", "walnut", "peanut", "cashew", "pecan", "pistachio", "chia", "flax"),
        ),
        (
            Food.Category.DAIRY,
            ("dairy", "milk", "cheese", "yogurt", "cream", "butter", "whey", "paneer", "ghee"),
        ),
        (
            Food.Category.FRUITS,
            ("fruit", "fruits", "berry", "berries", "apple", "banana", "citrus", "orange", "mango", "grape", "melon", "avocado"),
        ),
        (
            Food.Category.VEGETABLES,
            ("vegetable", "vegetables", "greens", "spinach", "broccoli", "carrot", "tomato", "potato", "onion", "salad", "cucumber"),
        ),
        (
            Food.Category.GRAINS,
            ("grain", "grains", "cereal", "pasta", "bread", "rice", "oat", "oats", "flour", "wheat", "bakery", "baked", "cracker", "millet", "quinoa"),
        ),
        (
            Food.Category.PROTEIN,
            ("poultry", "beef", "pork", "lamb", "veal", "game", "finfish", "shellfish", "seafood", "fish", "chicken", "turkey", "meat", "sausage", "legume", "bean", "lentil", "chickpea", "tofu", "tempeh", "egg", "eggs", "protein"),
        ),
    ]

    for source_text in (name_text, category_text):
        if not source_text:
            continue
        # Avoid matching whole-fruit or dairy foods purely on trailing composite words
        # ("Fruits and Fruit Juices", "Dairy and Egg Products") when scanning category text.
        if source_text is category_text:
            if "fruits and fruit juices" in source_text:
                return Food.Category.FRUITS
            if "dairy and egg products" in source_text:
                return Food.Category.DAIRY

        for category_choice, keywords in rules:
            if any(re.search(rf"\b{re.escape(kw)}\b", source_text) for kw in keywords):
                return category_choice

    return Food.Category.OTHER


def _get_usda_config():
    api_key = str(getattr(settings, "USDA_API_KEY", "") or "").strip()
    base_url = str(getattr(settings, "USDA_BASE_URL", "") or "").strip().rstrip("/")
    if not api_key or not base_url:
        raise USDAServiceError(
            "USDA FoodData Central is not configured on the server.",
            status_code=503,
        )
    return base_url, api_key


def _usda_get(path, params=None):
    """Execute a GET request to USDA FDC without ever logging or exposing api_key."""
    base_url, api_key = _get_usda_config()
    url = f"{base_url}/{path.lstrip('/')}"
    query_params = dict(params or {})
    query_params["api_key"] = api_key

    try:
        response = requests.get(url, params=query_params, timeout=USDA_TIMEOUT_SECONDS)
    except requests.Timeout:
        logger.warning("USDA request timed out for path %s", path)
        raise USDAServiceError(
            "USDA FoodData Central timed out. Please try again shortly.",
            status_code=504,
        )
    except requests.RequestException as exc:
        logger.warning("USDA request failed (%s) for path %s", type(exc).__name__, path)
        raise USDAServiceError(
            "USDA FoodData Central is temporarily unavailable. Please try again shortly.",
            status_code=502,
        )

    if response.status_code in (401, 403):
        logger.error("USDA rejected API credentials with status %s", response.status_code)
        raise USDAServiceError(
            "USDA FoodData Central authentication failed.",
            status_code=503,
        )
    if response.status_code == 404:
        raise USDAServiceError("USDA food record was not found.", status_code=404)
    if response.status_code == 429:
        logger.warning("USDA rate limit encountered on path %s", path)
        raise USDAServiceError(
            "USDA rate limit reached. Please try again shortly.",
            status_code=503,
        )
    if response.status_code >= 400:
        logger.warning("USDA returned HTTP %s for path %s", response.status_code, path)
        raise USDAServiceError(
            "USDA FoodData Central could not complete the request.",
            status_code=502,
        )

    try:
        payload = response.json()
    except ValueError:
        logger.warning("USDA returned malformed JSON for path %s", path)
        raise USDAServiceError(
            "USDA FoodData Central returned an invalid response.",
            status_code=502,
        )

    if not isinstance(payload, dict):
        logger.warning("USDA returned non-object JSON payload for path %s", path)
        raise USDAServiceError(
            "USDA FoodData Central returned an unexpected response.",
            status_code=502,
        )

    return payload


def _build_description(item, primary_name):
    parts = []
    for candidate in (
        item.get("additionalDescriptions"),
        _extract_category_text(item),
        item.get("dataType"),
    ):
        clean = " ".join(str(candidate or "").split())
        if clean and clean.casefold() != primary_name.casefold() and clean not in parts:
            parts.append(clean)
    return _truncate(" · ".join(parts), 255)


def format_search_item(item):
    """Map a single USDA /foods/search object to the BiteWise search schema."""
    if not isinstance(item, dict):
        return None

    fdc_id = item.get("fdcId")
    raw_name = " ".join(str(item.get("description") or "").split())
    if fdc_id is None or not raw_name:
        return None

    source_id = str(fdc_id).strip()
    if not source_id.isdigit():
        return None

    brand = _truncate(item.get("brandOwner") or item.get("brandName") or "", 120)
    nutrients = extract_nutrients(item)

    return {
        "source_id": source_id,
        "name": _truncate(raw_name, 160),
        "brand": brand,
        "description": _build_description(item, raw_name),
        "calories_kcal": float(nutrients["calories_kcal"]),
        "protein_g": float(nutrients["protein_g"]),
        "carbohydrates_g": float(nutrients["carbohydrates_g"]),
        "fat_g": float(nutrients["fat_g"]),
        "fiber_g": float(nutrients["fiber_g"]),
        "sugar_g": float(nutrients["sugar_g"]),
        "sodium_mg": float(nutrients["sodium_mg"]),
    }


def search_usda_foods(query, page_size=DEFAULT_PAGE_SIZE):
    """Search USDA FoodData Central and return normalized external food dicts."""
    clamped_size = max(MIN_PAGE_SIZE, min(int(page_size), MAX_PAGE_SIZE))
    payload = _usda_get(
        "/foods/search",
        params={"query": query, "pageSize": clamped_size},
    )

    raw_foods = payload.get("foods")
    if raw_foods is None:
        return []
    if not isinstance(raw_foods, list):
        raise USDAServiceError(
            "USDA FoodData Central returned an invalid search payload.",
            status_code=502,
        )

    results = []
    for item in raw_foods[:clamped_size]:
        formatted = format_search_item(item)
        if formatted is not None:
            results.append(formatted)
    return results


def _normalize_name_key(name):
    return " ".join(name.casefold().split())


def _disambiguate_name(base_name, brand, source_id):
    """Choose a unique <=160 char name preserving Food.normalized_name uniqueness."""
    clean_base = _truncate(base_name, 160)
    candidates = [clean_base]

    if brand:
        suffix = f" ({brand})"
        head_limit = max(1, 160 - len(suffix))
        candidates.append(f"{_truncate(base_name, head_limit)}{suffix}")

    id_suffix = f" [USDA {source_id}]"
    id_head_limit = max(1, 160 - len(id_suffix))
    candidates.append(f"{_truncate(base_name, id_head_limit)}{id_suffix}")

    for candidate in candidates:
        norm = _normalize_name_key(candidate)
        collision = (
            Food.objects.filter(normalized_name=norm)
            .exclude(source="USDA", source_id=source_id)
            .exists()
        )
        if not collision:
            return candidate

    fallback_suffix = f" [USDA {source_id}]"
    return f"{_truncate(base_name, max(1, 160 - len(fallback_suffix)))}{fallback_suffix}"


def import_usda_food(source_id):
    """Import a USDA food by FDC ID (or return existing USDA record) -> (Food, created)."""
    existing = Food.objects.filter(source="USDA", source_id=source_id).first()
    if existing is not None:
        return existing, False

    payload = _usda_get(f"/food/{source_id}")

    raw_name = " ".join(str(payload.get("description") or "").split())
    if not raw_name:
        raise USDAServiceError(
            "USDA food record did not contain a valid name.",
            status_code=502,
        )

    fdc_from_payload = payload.get("fdcId")
    resolved_source_id = (
        str(fdc_from_payload).strip()
        if fdc_from_payload is not None and str(fdc_from_payload).strip().isdigit()
        else source_id
    )

    if resolved_source_id != source_id:
        existing_resolved = Food.objects.filter(
            source="USDA", source_id=resolved_source_id
        ).first()
        if existing_resolved is not None:
            return existing_resolved, False

    brand = _truncate(payload.get("brandOwner") or payload.get("brandName") or "", 120)
    description = _build_description(payload, raw_name)
    category = map_usda_category(payload)
    nutrients = extract_nutrients(payload)

    name = _disambiguate_name(raw_name, brand, resolved_source_id)

    try:
        with transaction.atomic():
            food = Food.objects.create(
                name=name,
                category=category,
                brand=brand,
                description=description,
                serving_size_g=Decimal("100.00"),
                calories_kcal=nutrients["calories_kcal"],
                protein_g=nutrients["protein_g"],
                carbohydrates_g=nutrients["carbohydrates_g"],
                fat_g=nutrients["fat_g"],
                fiber_g=nutrients["fiber_g"],
                sugar_g=nutrients["sugar_g"],
                sodium_mg=nutrients["sodium_mg"],
                source="USDA",
                source_id=resolved_source_id,
            )
            return food, True
    except IntegrityError:
        # Handle concurrent duplicate-import race for the same (source, source_id).
        winner = Food.objects.filter(
            source="USDA", source_id=resolved_source_id
        ).first()
        if winner is not None:
            return winner, False

        # Rare race on normalized_name with a different item: retry with explicit USDA tag.
        id_suffix = f" [USDA {resolved_source_id}]"
        unique_name = f"{_truncate(raw_name, max(1, 160 - len(id_suffix)))}{id_suffix}"
        with transaction.atomic():
            food = Food.objects.create(
                name=unique_name,
                category=category,
                brand=brand,
                description=description,
                serving_size_g=Decimal("100.00"),
                calories_kcal=nutrients["calories_kcal"],
                protein_g=nutrients["protein_g"],
                carbohydrates_g=nutrients["carbohydrates_g"],
                fat_g=nutrients["fat_g"],
                fiber_g=nutrients["fiber_g"],
                sugar_g=nutrients["sugar_g"],
                sodium_mg=nutrients["sodium_mg"],
                source="USDA",
                source_id=resolved_source_id,
            )
            return food, True
