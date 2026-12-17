import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Utensils,
} from "lucide-react";

import Alert from "../components/Alert";
import Button from "../components/Button";
import Field, { inputClasses } from "../components/Field";
import { useGoals } from "../hooks/useGoals";
import { errorMessage } from "../services/api";
import {
  importUSDAFood,
  searchFoods,
  searchUSDAFoods,
} from "../services/foods";
import { createMeal, deleteMeal, fetchMeals } from "../services/meals";
import { longDate, parseISODate, relativeDay, toISODate } from "../utils/dates";
import { MEAL_LABELS, fmt, fmt1 } from "../utils/format";

const TYPES = ["breakfast", "lunch", "dinner", "snack"];
const MAX_INITIAL_RESULTS = 6;

function defaultMealType() {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 18) return "snack";
  return "dinner";
}

function shiftDate(isoDate, deltaDays) {
  const next = parseISODate(isoDate);
  next.setDate(next.getDate() + deltaDays);
  return toISODate(next);
}

function scaleNutrient(per100g, quantityG) {
  const qty = Number(quantityG);
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  return (Number(per100g || 0) * qty) / 100;
}

function computeDraftEntryTotals(item) {
  return {
    calories: scaleNutrient(item.calories_kcal, item.quantity_g),
    protein_g: scaleNutrient(item.protein_g, item.quantity_g),
    carbs_g: scaleNutrient(item.carbohydrates_g, item.quantity_g),
    fat_g: scaleNutrient(item.fat_g, item.quantity_g),
    fiber_g: scaleNutrient(item.fiber_g, item.quantity_g),
  };
}

function resolveCatalogFood(entryName, localResults) {
  const target = entryName.trim().toLowerCase();
  const exact = localResults.find(
    (food) => food.name?.trim().toLowerCase() === target
  );
  if (exact) return exact;
  return localResults.length === 1 ? localResults[0] : null;
}

const MEAL_IMAGES = {
  breakfast: "/images/meal-breakfast.jpg",
  lunch: "/images/meal-lunch.jpg",
  dinner: "/images/meal-dinner.jpg",
  snack: "/images/meal-snack.jpg",
};

function SummaryMetric({ label, consumed, target, unit = "g", overIsFine = false }) {
  const hasTarget = Number(target) > 0;
  const diff = hasTarget ? target - consumed : 0;
  const over = hasTarget && consumed > target && !overIsFine;
  const pct = hasTarget ? Math.min((consumed / target) * 100, 100) : 0;

  return (
    <div className="rounded-2xl border border-sage/80 bg-ivory/80 p-3.5">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-deep">
        {unit === "kcal" ? fmt(consumed) : fmt1(consumed)}{" "}
        <span className="text-sm font-semibold text-muted">{unit}</span>
      </p>
      {hasTarget ? (
        <>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-sage/80"
            role="progressbar"
            aria-label={`${label} progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                over ? "bg-accent" : "bg-brand"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs tabular-nums text-muted">
            of {fmt(target)} {unit} ·{" "}
            {diff >= 0
              ? `${unit === "kcal" ? fmt(diff) : fmt1(diff)} ${unit} left`
              : `${unit === "kcal" ? fmt(Math.abs(diff)) : fmt1(Math.abs(diff))} ${unit} ${
                  overIsFine ? "above goal" : "over"
                }`}
          </p>
        </>
      ) : (
        <p className="mt-1.5 text-xs text-muted">No target set</p>
      )}
    </div>
  );
}

export default function DiaryPage() {
  const todayStr = toISODate();
  const { status: goalsStatus, goals } = useGoals();

  const [date, setDate] = useState(todayStr);
  const [meals, setMeals] = useState([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [showAllResults, setShowAllResults] = useState(false);
  const [selected, setSelected] = useState([]);
  const [mealType, setMealType] = useState(defaultMealType);

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState("");

  // Scoped feedback: search/draft vs logged-meals section
  const [searchError, setSearchError] = useState("");
  const [searchNotice, setSearchNotice] = useState("");
  const [diaryError, setDiaryError] = useState("");
  const [diaryNotice, setDiaryNotice] = useState("");

  // Inline delete confirmation and inline meal editing state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [editingMealId, setEditingMealId] = useState(null);
  const [editItems, setEditItems] = useState([]);
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const searchInputRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setDiaryError("");
    try {
      setMeals(await fetchMeals(date));
    } catch (err) {
      setDiaryError(errorMessage(err) || "Could not load your diary.");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
    setConfirmDeleteId(null);
    setEditingMealId(null);
    setEditItems([]);
    setEditError("");
  }, [load]);

  function selectDate(nextDate) {
    if (!nextDate) return;
    const latestToday = toISODate();
    if (nextDate > latestToday) {
      setDate(latestToday);
      setDiaryNotice("Future dates cannot be logged. Showing today instead.");
      return;
    }
    setDiaryNotice("");
    setDate(nextDate);
  }

  // Search both the local BiteWise catalog and USDA.
  async function search(event) {
    event.preventDefault();

    const searchQuery = query.trim();
    if (!searchQuery) return;

    setSearching(true);
    setSearchError("");
    setSearchNotice("");
    setResults([]);
    setShowAllResults(false);
    setHasSearched(true);

    try {
      const localData = await searchFoods({
        q: searchQuery,
        pageSize: 12,
      });

      const localResults = Array.isArray(localData)
        ? localData
        : localData.results || [];

      const taggedLocal = localResults.map((food) => ({
        ...food,
        isExternal: false,
      }));

      let externalResults = [];

      try {
        const usdaData = await searchUSDAFoods({
          q: searchQuery,
          pageSize: 10,
        });

        externalResults = (usdaData.results || []).map((food) => ({
          ...food,
          isExternal: true,
        }));
      } catch (usdaError) {
        if (taggedLocal.length === 0) {
          throw usdaError;
        }
        setSearchNotice(
          "USDA search is temporarily unavailable. Showing BiteWise catalog foods."
        );
      }

      setResults([...taggedLocal, ...externalResults]);
    } catch (err) {
      setSearchError(errorMessage(err) || "Food search failed. Please try again.");
    } finally {
      setSearching(false);
    }
  }

  function addFood(food) {
    setSearchError("");
    setSelected((items) =>
      items.some((item) => item.id === food.id)
        ? items
        : [
            ...items,
            {
              id: food.id,
              name: food.name,
              quantity_g: "100",
              calories_kcal: Number(food.calories_kcal || 0),
              protein_g: Number(food.protein_g || 0),
              carbohydrates_g: Number(food.carbohydrates_g || 0),
              fat_g: Number(food.fat_g || 0),
              fiber_g: Number(food.fiber_g || 0),
            },
          ]
    );
    setSearchNotice(`${food.name} added to your ${MEAL_LABELS[mealType].toLowerCase()} draft.`);
  }

  async function handleUSDAImport(food) {
    if (importing) return;

    setImporting(food.source_id);
    setSearchError("");
    setSearchNotice("");

    try {
      const response = await importUSDAFood(food.source_id);
      if (!response.food?.id) {
        throw new Error("Imported food did not return a valid ID.");
      }

      addFood(response.food);
      setSearchNotice(
        `${response.food.name} ${
          response.created ? "imported and added" : "added from your catalog"
        }.`
      );
    } catch (err) {
      setSearchError(errorMessage(err) || "Could not import this USDA food.");
    } finally {
      setImporting("");
    }
  }

  function updateQuantity(id, value) {
    setSelected((items) =>
      items.map((item) =>
        item.id === id ? { ...item, quantity_g: value } : item
      )
    );
  }

  async function saveMeal() {
    if (!selected.length || saving) return;

    if (
      selected.some(
        (item) =>
          !Number(item.quantity_g) ||
          Number(item.quantity_g) <= 0 ||
          Number(item.quantity_g) > 10000
      )
    ) {
      setSearchError(
        "Enter a quantity between 0.1 g and 10,000 g for every food."
      );
      return;
    }

    setSaving(true);
    setSearchError("");
    setSearchNotice("");
    setDiaryError("");

    try {
      await createMeal({
        meal_type: mealType,
        date,
        items: selected.map((item) => ({
          food_id: item.id,
          quantity_g: Number(item.quantity_g),
        })),
      });

      const savedLabel = MEAL_LABELS[mealType];
      setSelected([]);
      setResults([]);
      setHasSearched(false);
      setQuery("");
      setDiaryNotice(`${savedLabel} saved to your diary.`);
      await load();
    } catch (err) {
      setSearchError(errorMessage(err) || "Could not save this meal.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmRemoveMeal(id) {
    if (deletingId) return;
    setDeletingId(id);
    setDiaryError("");
    setDiaryNotice("");

    try {
      await deleteMeal(id);
      setMeals((all) => all.filter((meal) => meal.id !== id));
      setConfirmDeleteId(null);
      if (editingMealId === id) {
        setEditingMealId(null);
        setEditItems([]);
      }
      setDiaryNotice("Meal removed from your diary.");
    } catch (err) {
      setDiaryError(errorMessage(err) || "Could not delete this meal.");
    } finally {
      setDeletingId(null);
    }
  }

  async function startEditingMeal(meal) {
    setEditingMealId(meal.id);
    setConfirmDeleteId(null);
    setEditError("");
    setEditLoading(true);
    setEditItems(
      meal.entries.map((entry) => ({
        entryId: entry.id,
        foodName: entry.food_name,
        quantity_g: String(entry.quantity_g),
        origQuantity: Number(entry.quantity_g),
        origCalories: Number(entry.calories || 0),
        origProtein: Number(entry.protein_g || 0),
        food: null,
        unresolved: false,
      }))
    );

    const resolved = await Promise.all(
      meal.entries.map(async (entry) => {
        try {
          const data = await searchFoods({ q: entry.food_name, pageSize: 10 });
          const list = Array.isArray(data) ? data : data.results || [];
          const matched = resolveCatalogFood(entry.food_name, list);
          return {
            entryId: entry.id,
            foodName: entry.food_name,
            quantity_g: String(entry.quantity_g),
            origQuantity: Number(entry.quantity_g),
            origCalories: Number(entry.calories || 0),
            origProtein: Number(entry.protein_g || 0),
            food: matched,
            unresolved: !matched,
          };
        } catch {
          return {
            entryId: entry.id,
            foodName: entry.food_name,
            quantity_g: String(entry.quantity_g),
            origQuantity: Number(entry.quantity_g),
            origCalories: Number(entry.calories || 0),
            origProtein: Number(entry.protein_g || 0),
            food: null,
            unresolved: true,
          };
        }
      })
    );

    setEditItems(resolved);
    setEditLoading(false);
  }

  function updateEditQuantity(entryId, value) {
    setEditItems((items) =>
      items.map((item) =>
        item.entryId === entryId ? { ...item, quantity_g: value } : item
      )
    );
  }

  function removeEditEntry(entryId) {
    setEditItems((items) => items.filter((item) => item.entryId !== entryId));
  }

  async function saveMealEdits(meal) {
    if (editSaving || editLoading) return;
    setEditError("");

    if (editItems.length === 0) {
      await confirmRemoveMeal(meal.id);
      return;
    }

    if (editItems.some((item) => !item.food?.id)) {
      setEditError(
        "Some entries could not be matched to the catalog for recalculation. Delete the meal and re-add those foods instead."
      );
      return;
    }

    if (
      editItems.some(
        (item) =>
          !Number(item.quantity_g) ||
          Number(item.quantity_g) <= 0 ||
          Number(item.quantity_g) > 10000
      )
    ) {
      setEditError("Enter a quantity between 0.1 g and 10,000 g for every food.");
      return;
    }

    setEditSaving(true);
    setDiaryError("");
    setDiaryNotice("");

    try {
      // Create the updated meal first so the existing meal is preserved if creation fails.
      await createMeal({
        meal_type: meal.meal_type,
        date: meal.date,
        items: editItems.map((item) => ({
          food_id: item.food.id,
          quantity_g: Number(item.quantity_g),
        })),
      });
      await deleteMeal(meal.id);

      setEditingMealId(null);
      setEditItems([]);
      setDiaryNotice(`${MEAL_LABELS[meal.meal_type]} updated.`);
      await load();
    } catch (err) {
      setEditError(errorMessage(err) || "Could not update this meal.");
    } finally {
      setEditSaving(false);
    }
  }

  function jumpToAddMeal(type) {
    setMealType(type);
    searchInputRef.current?.focus();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    searchInputRef.current?.scrollIntoView?.({
      behavior: reduced ? "auto" : "smooth",
      block: "center",
    });
  }

  const totals = useMemo(
    () =>
      meals.reduce(
        (sum, meal) => {
          Object.keys(sum).forEach((key) => {
            sum[key] += Number(meal.totals?.[key] || 0);
          });
          return sum;
        },
        { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }
      ),
    [meals]
  );

  const draftTotals = useMemo(
    () =>
      selected.reduce(
        (sum, item) => {
          const entry = computeDraftEntryTotals(item);
          sum.calories += entry.calories;
          sum.protein_g += entry.protein_g;
          sum.carbs_g += entry.carbs_g;
          sum.fat_g += entry.fat_g;
          sum.fiber_g += entry.fiber_g;
          return sum;
        },
        { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }
      ),
    [selected]
  );

  const mealsByType = useMemo(() => {
    const grouped = { breakfast: [], lunch: [], dinner: [], snack: [] };
    meals.forEach((meal) => {
      if (grouped[meal.meal_type]) {
        grouped[meal.meal_type].push(meal);
      }
    });
    return grouped;
  }, [meals]);

  const visibleResults = showAllResults
    ? results
    : results.slice(0, MAX_INITIAL_RESULTS);

  return (
    <div className="w-full min-w-0">
      <header className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
          Daily Log
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">
          Food diary
        </h1>
        <p className="mt-2 text-sm text-forest">
          Track daily meals against your nutrition targets and adjust portions anytime.
        </p>
      </header>

      {/* Daily nutrition & date navigation */}
      <section
        aria-labelledby="diary-day-heading"
        className="mb-6 rounded-3xl border border-sage bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-brand" aria-hidden="true" />
              <h2 id="diary-day-heading" className="font-display text-lg font-bold text-deep">
                {relativeDay(date, todayStr)}
              </h2>
            </div>
            <p className="mt-0.5 text-sm text-muted">{longDate(date)}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Previous day"
              onClick={() => selectDate(shiftDate(date, -1))}
              className="min-h-[44px] min-w-[44px] !px-3"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>

            <label htmlFor="diary-date" className="sr-only">
              Diary date
            </label>
            <input
              id="diary-date"
              type="date"
              max={todayStr}
              value={date}
              onChange={(event) => selectDate(event.target.value)}
              className={inputClasses({ className: "min-w-0 flex-1 sm:w-auto sm:flex-none" })}
            />

            <Button
              variant="secondary"
              size="sm"
              aria-label="Next day"
              disabled={date >= todayStr}
              onClick={() => selectDate(shiftDate(date, 1))}
              className="min-h-[44px] min-w-[44px] !px-3"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            {date !== todayStr && (
              <Button
                variant="subtle"
                size="sm"
                onClick={() => selectDate(todayStr)}
                className="min-h-[44px]"
              >
                Today
              </Button>
            )}
          </div>
        </div>

        {/* Calorie + Macro summary */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SummaryMetric
            label="Calories"
            consumed={totals.calories}
            target={goals?.calorie_target}
            unit="kcal"
          />
          <SummaryMetric
            label="Protein"
            consumed={totals.protein_g}
            target={goals?.protein_g}
            overIsFine
          />
          <SummaryMetric
            label="Carbs"
            consumed={totals.carbs_g}
            target={goals?.carbs_g}
          />
          <SummaryMetric
            label="Fat"
            consumed={totals.fat_g}
            target={goals?.fat_g}
          />
          <SummaryMetric
            label="Fiber"
            consumed={totals.fiber_g}
            target={goals?.fiber_g}
            overIsFine
          />
        </div>

        {goalsStatus === "error" && (
          <p className="mt-3 text-xs text-muted">
            Daily nutrition targets will appear here once your profile goals are ready.
          </p>
        )}
      </section>

      {/* Meal search and draft builder */}
      <section
        aria-labelledby="log-meal-heading"
        className="mb-6 rounded-3xl border border-sage bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5 text-brand" aria-hidden="true" />
          <h2 id="log-meal-heading" className="font-display text-lg font-bold text-deep">
            Log a meal
          </h2>
        </div>

        {/* 1-tap meal type pills */}
        <fieldset>
          <legend className="text-sm font-semibold text-deep">Meal</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {TYPES.map((type) => {
              const active = mealType === type;
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMealType(type)}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-deep text-ivory shadow-xs"
                      : "border border-sage bg-ivory/75 text-deep hover:border-brand hover:bg-white"
                  }`}
                >
                  {MEAL_LABELS[type]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <form onSubmit={search} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <Field
            ref={searchInputRef}
            label="Search foods"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. idli, oats, or banana"
            className="min-w-0 flex-1"
          />

          <Button
            type="submit"
            disabled={searching || !query.trim()}
            loading={searching}
            className="min-h-[44px] shrink-0"
          >
            {!searching && <Search className="h-4 w-4" aria-hidden="true" />}
            Search
          </Button>
        </form>

        {searchError && <Alert className="mt-4">{searchError}</Alert>}
        {searchNotice && (
          <Alert kind="info" className="mt-4">
            {searchNotice}
          </Alert>
        )}

        {searching && (
          <p
            role="status"
            aria-live="polite"
            className="mt-4 flex items-center gap-2 text-sm text-muted"
          >
            <LoaderCircle className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
            Searching BiteWise and USDA catalogs…
          </p>
        )}

        {!searching && hasSearched && results.length === 0 && !searchError && (
          <div className="mt-4 rounded-2xl bg-ivory p-4 text-center">
            <p className="font-semibold text-deep">
              No matching foods found for &ldquo;{query.trim()}&rdquo;
            </p>
            <p className="mt-1 text-sm text-muted">
              Try a shorter name or search for a single ingredient.
            </p>
          </div>
        )}

        {!hasSearched && !searching && results.length === 0 && (
          <p className="mt-3 text-xs text-muted">
            Search the BiteWise catalog or USDA database by food name, then adjust serving grams below.
          </p>
        )}

        {/* Search results */}
        {results.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-deep">
                Search results ({results.length})
              </h3>
              <button
                type="button"
                onClick={() => {
                  setResults([]);
                  setHasSearched(false);
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center text-xs font-semibold text-deep underline underline-offset-2"
              >
                Clear results
              </button>
            </div>

            <div className="divide-y divide-forest/10 rounded-2xl border border-forest/15">
              {visibleResults.map((food) => {
                const alreadyAdded =
                  !food.isExternal &&
                  selected.some((item) => item.id === food.id);
                return (
                  <div
                    key={
                      food.isExternal
                        ? `usda-${food.source_id}`
                        : `local-${food.id}`
                    }
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-deep">
                        {food.name}
                        {food.brand ? ` · ${food.brand}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-muted">
                        {food.calories_kcal} kcal / 100 g
                        {food.protein_g !== undefined &&
                          ` · P ${fmt1(food.protein_g)} g · C ${fmt1(
                            food.carbohydrates_g
                          )} g · F ${fmt1(food.fat_g)} g`}
                      </p>
                      <span className="mt-1 inline-flex min-w-0 max-w-full items-center gap-1 break-words text-xs font-medium text-muted">
                        {food.isExternal ? (
                          <>
                            <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="min-w-0 break-words">
                              USDA{food.description ? ` · ${food.description}` : ""}
                            </span>
                          </>
                        ) : (
                          "BiteWise catalog"
                        )}
                      </span>
                    </div>

                    {food.isExternal ? (
                      <Button
                        size="sm"
                        disabled={Boolean(importing)}
                        loading={importing === food.source_id}
                        onClick={() => handleUSDAImport(food)}
                        className="min-h-[44px] shrink-0"
                      >
                        {importing === food.source_id ? "Importing…" : "Import & Add"}
                      </Button>
                    ) : (
                      <Button
                        variant={alreadyAdded ? "subtle" : "secondary"}
                        size="sm"
                        onClick={() => addFood(food)}
                        className="min-h-[44px] min-w-[44px] shrink-0"
                      >
                        {alreadyAdded ? "Added" : "Add"}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>

            {results.length > MAX_INITIAL_RESULTS && (
              <button
                type="button"
                onClick={() => setShowAllResults((open) => !open)}
                className="mt-2 inline-flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-deep underline underline-offset-2"
              >
                {showAllResults
                  ? "Show fewer results"
                  : `Show all ${results.length} results`}
              </button>
            )}
          </div>
        )}

        {/* Selected meal draft with live nutrition totals */}
        {selected.length > 0 && (
          <div className="mt-5 rounded-2xl border border-sage bg-ivory/80 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-base font-bold text-deep">
                {MEAL_LABELS[mealType]} draft ({selected.length}{" "}
                {selected.length === 1 ? "food" : "foods"})
              </h3>
              <p className="text-sm font-bold tabular-nums text-deep">
                {fmt(draftTotals.calories)} kcal
              </p>
            </div>

            <div className="mt-3 space-y-3">
              {selected.map((item) => {
                const entryTotals = computeDraftEntryTotals(item);
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 ring-1 ring-sage sm:flex-nowrap sm:gap-3"
                  >
                    <div className="min-w-[140px] flex-1">
                      <p className="truncate text-sm font-semibold text-deep">
                        {item.name}
                      </p>
                      <p className="text-xs tabular-nums text-muted">
                        {fmt(entryTotals.calories)} kcal · Protein{" "}
                        {fmt1(entryTotals.protein_g)} g
                      </p>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold text-deep">
                      <span>g</span>
                      <input
                        aria-label={`${item.name} quantity in grams`}
                        type="number"
                        min="0.1"
                        max="10000"
                        step="0.1"
                        inputMode="decimal"
                        value={item.quantity_g}
                        onChange={(event) =>
                          updateQuantity(item.id, event.target.value)
                        }
                        className={inputClasses({ className: "w-24 tabular-nums" })}
                      />
                    </label>

                    <button
                      type="button"
                      aria-label={`Remove ${item.name} from draft`}
                      onClick={() =>
                        setSelected((all) =>
                          all.filter(
                            (selectedItem) => selectedItem.id !== item.id
                          )
                        )
                      }
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Live draft nutrition totals */}
            <div
              aria-live="polite"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-deep px-4 py-3 text-sm text-ivory"
            >
              <span className="font-semibold">Live draft total</span>
              <span className="tabular-nums">
                <strong>{fmt(draftTotals.calories)} kcal</strong> · P{" "}
                {fmt1(draftTotals.protein_g)} g · C {fmt1(draftTotals.carbs_g)} g · F{" "}
                {fmt1(draftTotals.fat_g)} g · Fiber {fmt1(draftTotals.fiber_g)} g
              </span>
            </div>

            <Button
              onClick={saveMeal}
              loading={saving}
              className="mt-4 w-full min-h-[44px]"
            >
              {!saving && <Check className="h-4 w-4" aria-hidden="true" />}
              Save {MEAL_LABELS[mealType]}
            </Button>
          </div>
        )}
      </section>

      {/* Logged meals grouped by Breakfast, Lunch, Dinner, Snacks */}
      <section
        aria-labelledby="meals-logged-heading"
        className="rounded-3xl border border-sage bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2">
          <Utensils className="h-5 w-5 text-brand" aria-hidden="true" />
          <h2 id="meals-logged-heading" className="font-display text-lg font-bold text-deep">
            Meals logged
          </h2>
        </div>

        {diaryError && <Alert className="mb-4">{diaryError}</Alert>}
        {diaryNotice && (
          <Alert kind="success" className="mb-4">
            {diaryNotice}
          </Alert>
        )}

        {loading ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-center gap-2 py-8 text-sm text-muted"
          >
            <LoaderCircle className="h-6 w-6 animate-spin text-brand" aria-hidden="true" />
            Loading meals…
          </div>
        ) : (
          <div className="space-y-5">
            {TYPES.map((type) => {
              const groupMeals = mealsByType[type] || [];
              const groupCalories = groupMeals.reduce(
                (sum, m) => sum + Number(m.totals?.calories || 0),
                0
              );
              const groupProtein = groupMeals.reduce(
                (sum, m) => sum + Number(m.totals?.protein_g || 0),
                0
              );

              return (
                <section
                  key={type}
                  aria-labelledby={`meal-group-${type}`}
                  className="rounded-2xl border border-sage bg-ivory/45 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={MEAL_IMAGES[type] ?? MEAL_IMAGES.lunch}
                        alt=""
                        className="h-11 w-11 shrink-0 rounded-xl border border-sage object-cover"
                      />
                      <div>
                        <h3
                          id={`meal-group-${type}`}
                          className="font-display text-base font-bold text-deep"
                        >
                          {MEAL_LABELS[type]}
                        </h3>
                        <p className="text-xs tabular-nums text-muted">
                          {groupMeals.length
                            ? `${fmt(groupCalories)} kcal · Protein ${fmt1(groupProtein)} g`
                            : "Nothing logged yet"}
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => jumpToAddMeal(type)}
                      className="min-h-[44px]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add {MEAL_LABELS[type].toLowerCase()}
                    </Button>
                  </div>

                  {groupMeals.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {groupMeals.map((meal) => {
                        const isEditing = editingMealId === meal.id;
                        const isConfirmingDelete = confirmDeleteId === meal.id;

                        return (
                          <article
                            key={meal.id}
                            className="rounded-2xl border border-forest/15 bg-white p-4"
                          >
                            {isEditing ? (
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm font-bold text-deep">
                                    Edit {MEAL_LABELS[meal.meal_type]} quantities
                                  </p>
                                  {editLoading && (
                                    <span className="flex items-center gap-1.5 text-xs text-muted">
                                      <LoaderCircle className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden="true" />
                                      Checking catalog…
                                    </span>
                                  )}
                                </div>

                                <div className="mt-3 space-y-2.5">
                                  {editItems.map((item) => (
                                    <div
                                      key={item.entryId}
                                      className="flex flex-wrap items-center gap-2 rounded-xl bg-ivory p-3 sm:flex-nowrap"
                                    >
                                      <div className="min-w-[140px] flex-1">
                                        <p className="truncate text-sm font-semibold text-deep">
                                          {item.foodName}
                                        </p>
                                        <p className="text-xs tabular-nums text-muted">
                                          {item.food
                                            ? `${fmt(
                                                scaleNutrient(
                                                  item.food.calories_kcal,
                                                  item.quantity_g
                                                )
                                              )} kcal`
                                            : item.unresolved
                                            ? "Catalog item unavailable for recalculation"
                                            : `Logged: ${fmt(item.origCalories)} kcal`}
                                        </p>
                                      </div>

                                      <label className="flex items-center gap-2 text-xs font-semibold text-deep">
                                        <span>g</span>
                                        <input
                                          aria-label={`Edit ${item.foodName} quantity in grams`}
                                          type="number"
                                          min="0.1"
                                          max="10000"
                                          step="0.1"
                                          inputMode="decimal"
                                          disabled={item.unresolved}
                                          value={item.quantity_g}
                                          onChange={(event) =>
                                            updateEditQuantity(
                                              item.entryId,
                                              event.target.value
                                            )
                                          }
                                          className={inputClasses({
                                            className: "w-24 tabular-nums",
                                          })}
                                        />
                                      </label>

                                      <button
                                        type="button"
                                        aria-label={`Remove ${item.foodName} from meal`}
                                        onClick={() => removeEditEntry(item.entryId)}
                                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl text-red-700 hover:bg-red-50"
                                      >
                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                    </div>
                                  ))}
                                </div>

                                {editItems.length === 0 && (
                                  <p className="mt-3 text-sm text-muted">
                                    All foods removed. Saving will delete this meal.
                                  </p>
                                )}

                                {editError && <Alert className="mt-3">{editError}</Alert>}

                                <div className="mt-4 flex flex-wrap gap-2">
                                  <Button
                                    size="sm"
                                    disabled={editLoading}
                                    loading={editSaving}
                                    onClick={() => saveMealEdits(meal)}
                                    className="min-h-[44px]"
                                  >
                                    {editItems.length === 0
                                      ? "Confirm delete meal"
                                      : "Save changes"}
                                  </Button>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => {
                                      setEditingMealId(null);
                                      setEditItems([]);
                                      setEditError("");
                                    }}
                                    className="min-h-[44px]"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-start justify-between gap-3">
                                  <ul className="min-w-0 flex-1 space-y-1.5">
                                    {meal.entries.map((entry) => (
                                      <li
                                        key={entry.id}
                                        className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm"
                                      >
                                        <span className="font-medium text-deep">
                                          {entry.food_name}{" "}
                                          <span className="tabular-nums text-muted">
                                            · {fmt1(entry.quantity_g)} g
                                          </span>
                                        </span>
                                        <span className="tabular-nums text-xs text-muted">
                                          <strong className="text-deep">
                                            {fmt(entry.calories)} kcal
                                          </strong>{" "}
                                          · P {fmt1(entry.protein_g)} g · C{" "}
                                          {fmt1(entry.carbs_g)} g · F{" "}
                                          {fmt1(entry.fat_g)} g
                                        </span>
                                      </li>
                                    ))}
                                  </ul>

                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => startEditingMeal(meal)}
                                      aria-label={`Edit ${MEAL_LABELS[meal.meal_type]} quantities`}
                                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-deep hover:bg-forest/5"
                                    >
                                      <Pencil className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDeleteId(
                                          isConfirmingDelete ? null : meal.id
                                        )
                                      }
                                      aria-label={`Delete ${MEAL_LABELS[meal.meal_type]} meal`}
                                      aria-expanded={isConfirmingDelete}
                                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-red-700 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>

                                <p className="mt-2 border-t border-forest/10 pt-2 text-xs tabular-nums text-muted">
                                  Meal total:{" "}
                                  <strong className="text-deep">
                                    {fmt(meal.totals?.calories)} kcal
                                  </strong>{" "}
                                  · Protein {fmt1(meal.totals?.protein_g)} g · Carbs{" "}
                                  {fmt1(meal.totals?.carbs_g)} g · Fat{" "}
                                  {fmt1(meal.totals?.fat_g)} g · Fiber{" "}
                                  {fmt1(meal.totals?.fiber_g)} g
                                </p>

                                {isConfirmingDelete && (
                                  <div
                                    role="alertdialog"
                                    aria-label={`Confirm deleting ${MEAL_LABELS[meal.meal_type]}`}
                                    className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 p-3 ring-1 ring-red-700/20"
                                  >
                                    <p className="text-sm font-medium text-red-900">
                                      Delete this {MEAL_LABELS[meal.meal_type].toLowerCase()} meal and its entries?
                                    </p>
                                    <div className="flex gap-2">
                                      <Button
                                        variant="danger"
                                        size="sm"
                                        loading={deletingId === meal.id}
                                        onClick={() => confirmRemoveMeal(meal.id)}
                                        className="min-h-[44px]"
                                      >
                                        Confirm delete
                                      </Button>
                                      <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="min-h-[44px]"
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
