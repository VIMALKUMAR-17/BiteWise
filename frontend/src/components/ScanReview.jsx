import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Database,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import {
  calculateFoodNutrition,
  importUSDAFood,
  searchFoods,
  searchUSDAFoods,
} from "../services/foods";
import { confirmFoodAnalysis } from "../services/scanner";
import { logReviewAsMeal } from "../services/meals";
import { errorMessage } from "../services/api";
import { MEAL_LABELS, fmt, fmt1 } from "../utils/format";
import Alert from "./Alert";
import Button, { buttonClasses } from "./Button";
import { inputClasses } from "./Field";

const MAX_VISIBLE_MATCHES = 4;
const PORTION_DEBOUNCE_MS = 350;

const number = (value) => Number(value || 0);
const today = () => new Date().toLocaleDateString("en-CA");

function defaultMealType() {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 18) return "snack";
  return "dinner";
}

function getResults(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}

function createItem(item, index) {
  const rawPortion = number(item.portion_g);
  const portionG = rawPortion > 0 ? Math.round(rawPortion * 10) / 10 : 100;
  return {
    key: `item-${index}-${Date.now()}`,
    aiName: item.name || "",
    aiDescription: item.description || "",
    searchQuery: item.name || "",
    confidence: number(item.confidence),
    portionG: String(portionG),
    foodId: "",
    matchedFood: null,
    options: [],
    externalOptions: [],
    importingSourceId: "",
    nutrition: null,
    searching: Boolean(item.name?.trim()),
    calculating: false,
    matchOpen: !item.name?.trim(),
    showAllLocal: false,
    showAllUsda: false,
    error: "",
  };
}

function createManualItem(index) {
  return {
    key: `manual-${index}-${Date.now()}`,
    aiName: "",
    aiDescription: "",
    searchQuery: "",
    confidence: 0,
    portionG: "100",
    foodId: "",
    matchedFood: null,
    options: [],
    externalOptions: [],
    importingSourceId: "",
    nutrition: null,
    searching: false,
    calculating: false,
    matchOpen: true,
    showAllLocal: false,
    showAllUsda: false,
    error: "",
  };
}

export default function ScanReview({ result, onStartOver }) {
  const [items, setItems] = useState(() =>
    (result?.items || []).map(createItem)
  );
  const [mealDescription, setMealDescription] = useState(
    result?.meal_description || ""
  );
  const [confirmed, setConfirmed] = useState(null);
  const [saving, setSaving] = useState(false);
  const [diaryMealType, setDiaryMealType] = useState(defaultMealType);
  const [diaryDate, setDiaryDate] = useState(today);
  const [diarySaved, setDiarySaved] = useState(false);
  const [error, setError] = useState("");

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const portionTimers = useRef({});
  const calcSeq = useRef({});
  const searchSeq = useRef({});

  useEffect(() => {
    const timers = portionTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  function updateItem(key, patch) {
    setItems((current) =>
      current.map((item) =>
        item.key === key
          ? { ...item, ...(typeof patch === "function" ? patch(item) : patch) }
          : item
      )
    );
  }

  async function runCalculation(key, foodId, portionVal) {
    const qty = number(portionVal);
    if (!foodId || qty <= 0 || qty > 10000) return;

    const seq = (calcSeq.current[key] || 0) + 1;
    calcSeq.current[key] = seq;

    updateItem(key, { calculating: true, error: "" });
    try {
      const nutrition = await calculateFoodNutrition(Number(foodId), qty);
      if (calcSeq.current[key] !== seq) return;
      updateItem(key, { nutrition, calculating: false });
    } catch (err) {
      if (calcSeq.current[key] !== seq) return;
      updateItem(key, {
        calculating: false,
        error:
          errorMessage(err) ||
          "Could not calculate nutrition for this portion. Try again.",
      });
    }
  }

  async function selectLocalFood(key, food, portionOverride) {
    const current = itemsRef.current.find((entry) => entry.key === key);
    const portion = portionOverride ?? current?.portionG ?? "100";
    clearTimeout(portionTimers.current[key]);

    updateItem(key, {
      foodId: String(food.id),
      matchedFood: food,
      nutrition: null,
      matchOpen: false,
      error: "",
    });
    await runCalculation(key, food.id, portion);
  }

  async function importAndSelectUSDA(key, food, { keepOpenOnFailure = false } = {}) {
    const sourceId = food?.source_id;
    if (!sourceId) {
      updateItem(key, {
        error: "This USDA result does not have a valid food ID.",
      });
      return false;
    }

    updateItem(key, {
      importingSourceId: String(sourceId),
      error: "",
    });

    try {
      const response = await importUSDAFood(sourceId);
      const importedFood = response?.food;
      if (!importedFood?.id) {
        throw new Error("USDA import did not return a valid BiteWise food ID.");
      }

      const current = itemsRef.current.find((entry) => entry.key === key);
      const portion = current?.portionG ?? "100";

      updateItem(key, (prev) => ({
        importingSourceId: "",
        externalOptions: prev.externalOptions.filter(
          (entry) => String(entry.source_id) !== String(sourceId)
        ),
        options: prev.options.some((entry) => String(entry.id) === String(importedFood.id))
          ? prev.options
          : [importedFood, ...prev.options],
      }));

      await selectLocalFood(key, importedFood, portion);
      return true;
    } catch (err) {
      updateItem(key, {
        importingSourceId: "",
        ...(keepOpenOnFailure ? { matchOpen: true } : {}),
        error:
          errorMessage(err) ||
          "Could not import this USDA food. Choose another match or try again.",
      });
      return false;
    }
  }

  async function findMatches(key, rawQuery, { autoSelectBest = false } = {}) {
    const query = rawQuery.trim();
    if (!query) {
      updateItem(key, {
        searching: false,
        error: "Enter a food name to search the catalog.",
      });
      return;
    }

    const seq = (searchSeq.current[key] || 0) + 1;
    searchSeq.current[key] = seq;

    updateItem(key, {
      searching: true,
      error: "",
      showAllLocal: false,
      showAllUsda: false,
    });

    const [localResult, usdaResult] = await Promise.allSettled([
      searchFoods({ q: query, pageSize: 8 }),
      searchUSDAFoods({ q: query, pageSize: 6 }),
    ]);

    if (searchSeq.current[key] !== seq) return;

    const localFoods =
      localResult.status === "fulfilled" ? getResults(localResult.value) : [];
    const usdaFoods =
      usdaResult.status === "fulfilled" ? getResults(usdaResult.value) : [];

    const searchErrors = [];
    if (localResult.status === "rejected") {
      searchErrors.push(errorMessage(localResult.reason));
    }
    if (usdaResult.status === "rejected") {
      searchErrors.push(errorMessage(usdaResult.reason));
    }

    const hasAnyMatch = localFoods.length > 0 || usdaFoods.length > 0;
    const noMatchError = hasAnyMatch
      ? ""
      : searchErrors.filter(Boolean).join(" ") ||
        `No matching food found for "${query}". Try a simpler name.`;

    updateItem(key, {
      options: localFoods,
      externalOptions: usdaFoods,
      searching: false,
      error: noMatchError,
      matchOpen: autoSelectBest ? !hasAnyMatch : true,
    });

    if (!autoSelectBest) return;

    if (localFoods.length > 0) {
      await selectLocalFood(key, localFoods[0]);
    } else if (usdaFoods.length > 0) {
      await importAndSelectUSDA(key, usdaFoods[0], { keepOpenOnFailure: true });
    }
  }

  // Automatically find and calculate the best catalog match for detected items once on mount.
  useEffect(() => {
    itemsRef.current.forEach((item) => {
      if (item.aiName.trim()) {
        findMatches(item.key, item.aiName, { autoSelectBest: true });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handlePortionChange(item, nextValue) {
    clearTimeout(portionTimers.current[item.key]);
    const numeric = number(nextValue);
    const invalid = nextValue !== "" && (numeric <= 0 || numeric > 10000);

    updateItem(item.key, {
      portionG: nextValue,
      nutrition: invalid || nextValue === "" ? null : item.nutrition,
      error: invalid ? "Enter a portion between 0.1 and 10,000 g." : "",
    });

    if (!item.foodId || nextValue === "" || invalid) return;

    portionTimers.current[item.key] = setTimeout(() => {
      runCalculation(item.key, item.foodId, nextValue);
    }, PORTION_DEBOUNCE_MS);
  }

  function removeItem(key) {
    clearTimeout(portionTimers.current[key]);
    setItems((current) => current.filter((entry) => entry.key !== key));
  }

  const totals = useMemo(
    () =>
      items.reduce(
        (sum, item) => {
          if (!item.nutrition) return sum;
          sum.calories_kcal += number(item.nutrition.calories_kcal);
          sum.protein_g += number(item.nutrition.protein_g);
          sum.carbohydrates_g += number(item.nutrition.carbohydrates_g);
          sum.fat_g += number(item.nutrition.fat_g);
          sum.fiber_g += number(item.nutrition.fiber_g);
          return sum;
        },
        {
          calories_kcal: 0,
          protein_g: 0,
          carbohydrates_g: 0,
          fat_g: 0,
          fiber_g: 0,
        }
      ),
    [items]
  );

  const matchedCount = items.filter(
    (item) => item.foodId && item.nutrition && !item.calculating && number(item.portionG) > 0
  ).length;

  const ready =
    items.length > 0 &&
    matchedCount === items.length &&
    items.every((item) => !item.searching && !item.importingSourceId);

  async function confirmAndAddToDiary() {
    if (!ready || saving || diarySaved) return;

    setSaving(true);
    setError("");

    try {
      // Reuse an already-created review if only the diary step failed on an earlier attempt.
      let review = confirmed;
      if (!review?.id) {
        review = await confirmFoodAnalysis({
          meal_description: mealDescription,
          items: items.map((item) => ({
            food_id: Number(item.foodId),
            ai_name: item.aiName || item.matchedFood?.name || item.searchQuery,
            quantity_g: number(item.portionG),
            confidence: item.confidence,
          })),
        });
        setConfirmed(review);
      }

      await logReviewAsMeal({
        review_id: review.id,
        meal_type: diaryMealType,
        date: diaryDate,
      });

      setDiarySaved(true);
    } catch (err) {
      setError(
        errorMessage(err) ||
          "Could not add this meal to your food diary. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  if (diarySaved) {
    return (
      <section
        aria-live="polite"
        className="rounded-3xl border border-sage bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex items-center gap-3">
          <span className="rounded-2xl bg-sage/55 p-3 text-brand">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
              Saved to diary
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-extrabold text-deep">
              Meal added to your food diary
            </h2>
            <p className="mt-1 text-sm text-muted">
              Logged to {MEAL_LABELS[diaryMealType]} for {diaryDate}.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-deep p-5 text-ivory">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">
            Confirmed meal total
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
            {fmt(Math.round(totals.calories_kcal))} kcal
          </p>
          <p className="mt-1 text-sm text-sage">
            {items.length} confirmed {items.length === 1 ? "food" : "foods"} · Protein{" "}
            <span className="tabular-nums">{fmt1(totals.protein_g)} g</span> · Carbs{" "}
            <span className="tabular-nums">{fmt1(totals.carbohydrates_g)} g</span> · Fat{" "}
            <span className="tabular-nums">{fmt1(totals.fat_g)} g</span>
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/diary" className={buttonClasses({ variant: "primary" })}>
            View food diary
          </Link>
          <Button variant="secondary" onClick={onStartOver}>
            Scan another meal
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="scan-review-heading"
      className="rounded-3xl border border-sage bg-white p-5 shadow-xs sm:p-7"
    >
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
          Human-in-the-loop check
        </p>
        <h2
          id="scan-review-heading"
          className="mt-1 font-display text-2xl font-extrabold text-deep"
        >
          Review & log your meal
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-muted">
          Check each detected food and portion below. Nutrition updates automatically when you adjust grams, and nothing is saved until you confirm.
        </p>
      </div>

      {mealDescription !== "" && (
        <label className="mb-5 block text-sm font-semibold text-deep">
          Meal note
          <input
            value={mealDescription}
            onChange={(e) => setMealDescription(e.target.value)}
            maxLength={500}
            className={`mt-1.5 font-normal ${inputClasses()}`}
          />
        </label>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-sage bg-ivory/75 p-5 text-center">
          <p className="font-semibold text-deep">
            {result?.items?.length ? "No foods left in this meal" : "No identifiable food was detected"}
          </p>
          <p className="mt-1 text-sm text-muted">
            {result?.items?.length
              ? "Add a food manually below or start a new scan."
              : "Try a brighter, closer photo or add a food manually below."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => {
            const visibleLocal = item.showAllLocal
              ? item.options
              : item.options.slice(0, MAX_VISIBLE_MATCHES);
            const visibleUsda = item.showAllUsda
              ? item.externalOptions
              : item.externalOptions.slice(0, MAX_VISIBLE_MATCHES);

            return (
              <article
                key={item.key}
                className="rounded-2xl border border-sage bg-white p-4 sm:p-5"
              >
                {/* Header: detected food + match badge + remove */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-bold capitalize text-deep">
                        {item.aiName || item.matchedFood?.name || `Food ${index + 1}`}
                      </h3>
                      {item.confidence > 0 && (
                        <span className="rounded-full bg-sage/60 px-2.5 py-0.5 text-xs font-bold tabular-nums text-deep">
                          {Math.round(item.confidence * 100)}% AI match
                        </span>
                      )}
                    </div>
                    {item.aiDescription && (
                      <p className="mt-1 text-sm text-muted">{item.aiDescription}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${item.aiName || item.matchedFood?.name || `food ${index + 1}`}`}
                    onClick={() => removeItem(item.key)}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Matched food & editable portion */}
                <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_140px] sm:items-end">
                  <div className="rounded-xl border border-sage/75 bg-ivory/75 px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-muted">
                      Best catalog match
                    </p>
                    {item.searching ? (
                      <p
                        role="status"
                        aria-live="polite"
                        className="mt-1 flex items-center gap-2 text-sm font-medium text-deep"
                      >
                        <LoaderCircle className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
                        Finding best match…
                      </p>
                    ) : item.matchedFood ? (
                      <div className="mt-0.5">
                        <p className="text-sm font-semibold text-deep">
                          {item.matchedFood.name}
                          {item.matchedFood.brand ? ` · ${item.matchedFood.brand}` : ""}
                        </p>
                        <p className="text-xs tabular-nums text-muted">
                          {item.matchedFood.calories_kcal} kcal per 100 g
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 text-sm font-medium text-deep">
                        {item.importingSourceId
                          ? "Importing USDA match…"
                          : "No catalog food selected"}
                      </p>
                    )}
                  </div>

                  <label className="text-sm font-semibold text-deep">
                    Portion (g)
                    <input
                      type="number"
                      min="0.1"
                      max="10000"
                      step="0.1"
                      inputMode="decimal"
                      value={item.portionG}
                      onChange={(e) => handlePortionChange(item, e.target.value)}
                      className={`mt-1 tabular-nums font-normal ${inputClasses()}`}
                    />
                  </label>
                </div>

                {/* Calculated nutrition */}
                {item.calculating && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="mt-3 flex items-center gap-2 text-xs font-medium text-muted"
                  >
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden="true" />
                    Updating nutrition…
                  </p>
                )}

                {item.nutrition && !item.calculating && (
                  <div
                    aria-live="polite"
                    className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-sage/75 bg-ivory/75 p-3 text-sm sm:grid-cols-5"
                  >
                    <div>
                      <p className="text-xs text-muted">Calories</p>
                      <strong className="tabular-nums text-deep">
                        {fmt(Math.round(number(item.nutrition.calories_kcal)))} kcal
                      </strong>
                    </div>
                    <div>
                      <p className="text-xs text-muted">Protein</p>
                      <strong className="tabular-nums text-deep">
                        {fmt1(item.nutrition.protein_g)} g
                      </strong>
                    </div>
                    <div>
                      <p className="text-xs text-muted">Carbs</p>
                      <strong className="tabular-nums text-deep">
                        {fmt1(item.nutrition.carbohydrates_g)} g
                      </strong>
                    </div>
                    <div>
                      <p className="text-xs text-muted">Fat</p>
                      <strong className="tabular-nums text-deep">
                        {fmt1(item.nutrition.fat_g)} g
                      </strong>
                    </div>
                    <div>
                      <p className="text-xs text-muted">Fiber</p>
                      <strong className="tabular-nums text-deep">
                        {fmt1(item.nutrition.fiber_g)} g
                      </strong>
                    </div>
                  </div>
                )}

                {item.error && (
                  <Alert className="mt-3">{item.error}</Alert>
                )}

                {/* Collapsible "Change food match" */}
                <div className="mt-3 border-t border-sage/75 pt-3">
                  <button
                    type="button"
                    aria-expanded={item.matchOpen}
                    onClick={() =>
                      updateItem(item.key, { matchOpen: !item.matchOpen })
                    }
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold text-deep hover:bg-sage/35"
                  >
                    {item.matchOpen ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                    Change food match
                    {(item.options.length > 1 || item.externalOptions.length > 0) && (
                      <span className="text-xs font-normal text-muted">
                        ({item.options.length + item.externalOptions.length} options)
                      </span>
                    )}
                  </button>

                  {item.matchOpen && (
                    <div className="mt-3 space-y-3 rounded-2xl border border-sage bg-ivory/75 p-3.5">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          aria-label={`Search catalog for food ${index + 1}`}
                          value={item.searchQuery}
                          onChange={(e) =>
                            updateItem(item.key, { searchQuery: e.target.value })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              findMatches(item.key, item.searchQuery);
                            }
                          }}
                          placeholder="Search food name, e.g. dal or oats"
                          maxLength={160}
                          className={inputClasses({ className: "min-w-0 flex-1" })}
                        />
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => findMatches(item.key, item.searchQuery)}
                          disabled={!item.searchQuery.trim() || item.searching}
                          loading={item.searching}
                          className="min-h-[44px] shrink-0"
                        >
                          {!item.searching && (
                            <Search className="h-4 w-4" aria-hidden="true" />
                          )}
                          Search
                        </Button>
                      </div>

                      {visibleLocal.length > 0 && (
                        <div>
                          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                            BiteWise catalog
                          </p>
                          <div className="divide-y divide-forest/10 rounded-xl border border-forest/10 bg-white">
                            {visibleLocal.map((food) => {
                              const isSelected =
                                String(item.foodId) === String(food.id);
                              return (
                                <div
                                  key={food.id}
                                  className="flex items-center justify-between gap-3 p-2.5"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-deep">
                                      {food.name}
                                      {food.brand ? ` · ${food.brand}` : ""}
                                    </p>
                                    <p className="text-xs tabular-nums text-muted">
                                      {food.calories_kcal} kcal / 100 g
                                    </p>
                                  </div>
                                  <Button
                                    variant={isSelected ? "primary" : "secondary"}
                                    size="sm"
                                    onClick={() => selectLocalFood(item.key, food)}
                                    className="min-h-[44px] shrink-0"
                                  >
                                    {isSelected ? "Selected" : "Use match"}
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                          {item.options.length > MAX_VISIBLE_MATCHES && (
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.key, {
                                  showAllLocal: !item.showAllLocal,
                                })
                              }
                              className="mt-1.5 inline-flex min-h-[44px] cursor-pointer items-center text-xs font-semibold text-deep underline underline-offset-2"
                            >
                              {item.showAllLocal
                                ? "Show fewer matches"
                                : `Show all ${item.options.length} catalog matches`}
                            </button>
                          )}
                        </div>
                      )}

                      {visibleUsda.length > 0 && (
                        <div>
                          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                            <Database className="h-3.5 w-3.5" aria-hidden="true" />
                            USDA food database
                          </p>
                          <div className="divide-y divide-forest/10 rounded-xl border border-forest/10 bg-white">
                            {visibleUsda.map((food) => {
                              const importingThis =
                                item.importingSourceId === String(food.source_id);
                              return (
                                <div
                                  key={food.source_id}
                                  className="flex items-center justify-between gap-3 p-2.5"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-deep">
                                      {food.name}
                                    </p>
                                    <p className="text-xs tabular-nums text-muted">
                                      {food.description || "USDA"} ·{" "}
                                      {food.calories_kcal} kcal / 100 g
                                    </p>
                                  </div>
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      importAndSelectUSDA(item.key, food)
                                    }
                                    disabled={Boolean(item.importingSourceId)}
                                    loading={importingThis}
                                    className="min-h-[44px] shrink-0"
                                  >
                                    {importingThis ? "Importing…" : "Import & use"}
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                          {item.externalOptions.length > MAX_VISIBLE_MATCHES && (
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.key, {
                                  showAllUsda: !item.showAllUsda,
                                })
                              }
                              className="mt-1.5 inline-flex min-h-[44px] cursor-pointer items-center text-xs font-semibold text-deep underline underline-offset-2"
                            >
                              {item.showAllUsda
                                ? "Show fewer USDA matches"
                                : `Show all ${item.externalOptions.length} USDA matches`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-4">
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            setItems((all) => [...all, createManualItem(all.length)])
          }
          className="min-h-[44px]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add food manually
        </Button>
      </div>

      {/* Confirmed meal total */}
      <div className="mt-6 rounded-2xl bg-deep p-5 text-ivory">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">
            Estimated meal total
          </p>
          <p className="text-xs font-medium tabular-nums text-sage">
            {matchedCount} of {items.length}{" "}
            {items.length === 1 ? "food" : "foods"} matched
          </p>
        </div>
        <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
          {fmt(Math.round(totals.calories_kcal))} kcal
        </p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-sage">
          <span>Protein {fmt1(totals.protein_g)} g</span>
          <span>Carbs {fmt1(totals.carbohydrates_g)} g</span>
          <span>Fat {fmt1(totals.fat_g)} g</span>
          <span>Fiber {fmt1(totals.fiber_g)} g</span>
        </div>
      </div>

      {/* Log destination controls */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-deep">
          Meal type
          <select
            value={diaryMealType}
            onChange={(e) => setDiaryMealType(e.target.value)}
            className={`mt-1.5 font-normal ${inputClasses()}`}
          >
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snack">Snacks</option>
          </select>
        </label>

        <label className="text-sm font-semibold text-deep">
          Diary date
          <input
            type="date"
            max={today()}
            value={diaryDate}
            onChange={(e) => setDiaryDate(e.target.value)}
            className={`mt-1.5 font-normal ${inputClasses()}`}
          />
        </label>
      </div>

      {error && <Alert className="mt-4">{error}</Alert>}

      <Button
        onClick={confirmAndAddToDiary}
        disabled={!ready || saving}
        loading={saving}
        className="mt-5 w-full min-h-[44px]"
      >
        {saving ? (
          "Confirming & adding to diary…"
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Confirm & add to diary
          </>
        )}
      </Button>

      <div className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted">
        <CircleHelp className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          Nutrition is calculated from catalog records you confirm, never auto-logged from AI guesses. Match every food and verify portions above before adding to your diary.
        </p>
      </div>
    </section>
  );
}
