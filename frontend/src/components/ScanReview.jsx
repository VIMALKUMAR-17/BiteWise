
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  CircleHelp,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import {
  calculateFoodNutrition,
  searchFoods,
  searchUSDAFoods,
  importUSDAFood,
} from "../services/foods";

import { confirmFoodAnalysis } from "../services/scanner";
import { logReviewAsMeal } from "../services/meals";
import { errorMessage } from "../services/api";

const number = (value) => Number(value || 0);

function getResults(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}

function createItem(item, index) {
  return {
    key: `${Date.now()}-${index}`,
    aiName: item.name,
    name: item.name,
    confidence: item.confidence,
    portionG: Math.max(1, Math.round(number(item.portion_g) || 100)),
    foodId: "",
    options: [],
    externalOptions: [],
    importingSourceId: "",
    nutrition: null,
    searching: false,
    calculating: false,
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
  const [logging, setLogging] = useState(false);
  const [diaryMealType, setDiaryMealType] = useState("breakfast");
  const [diaryDate, setDiaryDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );
  const [diarySaved, setDiarySaved] = useState(false);
  const [error, setError] = useState("");

  function updateItem(key, patch) {
    setItems((current) =>
      current.map((item) =>
        item.key === key ? { ...item, ...patch } : item
      )
    );
  }

  // Search both the local BiteWise catalog and USDA.
  async function findFood(item) {
    const query = item.name.trim();

    if (!query) return;

    updateItem(item.key, {
      searching: true,
      error: "",
      options: [],
      externalOptions: [],
      foodId: "",
      nutrition: null,
    });

    const [localResult, usdaResult] = await Promise.allSettled([
      searchFoods({ q: query, pageSize: 10 }),
      searchUSDAFoods({ q: query, pageSize: 10 }),
    ]);

    const localFoods =
      localResult.status === "fulfilled"
        ? getResults(localResult.value)
        : [];

    const usdaFoods =
      usdaResult.status === "fulfilled"
        ? getResults(usdaResult.value)
        : [];

    const searchErrors = [];

    if (localResult.status === "rejected") {
      searchErrors.push(errorMessage(localResult.reason));
    }

    if (usdaResult.status === "rejected") {
      searchErrors.push(errorMessage(usdaResult.reason));
    }

    updateItem(item.key, {
      options: localFoods,
      externalOptions: usdaFoods,
      searching: false,
      error:
        localFoods.length || usdaFoods.length
          ? ""
          : searchErrors.filter(Boolean).join(" ") ||
            "No matching food found in BiteWise or USDA. Try another food name.",
    });
  }

  // Import a USDA result, then calculate nutrition using its BiteWise ID.
  async function importAndSelect(item, food) {
    const sourceId = food.source_id;

    if (!sourceId) {
      updateItem(item.key, {
        error: "This USDA result does not have a valid food ID.",
      });
      return;
    }

    updateItem(item.key, {
      importingSourceId: String(sourceId),
      error: "",
    });

    try {
      const response = await importUSDAFood(sourceId);
      const importedFood = response?.food;

      if (!importedFood?.id) {
        throw new Error("USDA import did not return a valid BiteWise food ID.");
      }

      // Remove the imported result from external results.
      updateItem(item.key, {
        externalOptions: [],
        importingSourceId: "",
        options: [
          importedFood,
        ],
      });

      await selectFood(item, importedFood.id);
    } catch (err) {
      updateItem(item.key, {
        importingSourceId: "",
        error:
          errorMessage(err) ||
          "Could not import this USDA food. Please try again.",
      });
    }
  }

  async function selectFood(item, foodId) {
    updateItem(item.key, {
      foodId: String(foodId),
      nutrition: null,
      calculating: true,
      error: "",
    });

    try {
      const nutrition = await calculateFoodNutrition(
        foodId,
        item.portionG
      );

      updateItem(item.key, {
        nutrition,
        calculating: false,
      });
    } catch (err) {
      updateItem(item.key, {
        calculating: false,
        error:
          errorMessage(err) ||
          "Could not calculate nutrition.",
      });
    }
  }

  async function recalculate(item) {
    if (!item.foodId || number(item.portionG) <= 0) return;

    updateItem(item.key, {
      calculating: true,
      error: "",
    });

    try {
      const nutrition = await calculateFoodNutrition(
        item.foodId,
        item.portionG
      );

      updateItem(item.key, {
        nutrition,
        calculating: false,
      });
    } catch (err) {
      updateItem(item.key, {
        calculating: false,
        error:
          errorMessage(err) ||
          "Could not calculate nutrition.",
      });
    }
  }

  const totals = useMemo(
    () =>
      items.reduce(
        (sum, item) => {
          if (!item.nutrition) return sum;

          sum.calories_kcal += number(
            item.nutrition.calories_kcal
          );
          sum.protein_g += number(item.nutrition.protein_g);
          sum.carbohydrates_g += number(
            item.nutrition.carbohydrates_g
          );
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

  const ready =
    items.length > 0 &&
    items.every(
      (item) =>
        item.foodId &&
        item.nutrition &&
        !item.calculating &&
        number(item.portionG) > 0
    );

  async function confirm() {
    if (!ready || saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await confirmFoodAnalysis({
        meal_description: mealDescription,
        items: items.map((item) => ({
          food_id: Number(item.foodId),
          ai_name: item.aiName,
          quantity_g: item.portionG,
          confidence: item.confidence,
        })),
      });

      setConfirmed(response);
    } catch (err) {
      setError(
        errorMessage(err) ||
          "Could not confirm this analysis. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function addConfirmedToDiary() {
    if (!confirmed?.id || logging || diarySaved) return;

    setLogging(true);
    setError("");

    try {
      await logReviewAsMeal({
        review_id: confirmed.id,
        meal_type: diaryMealType,
        date: diaryDate,
      });

      setDiarySaved(true);
    } catch (err) {
      setError(
        errorMessage(err) ||
          "Could not add this meal to your diary."
      );
    } finally {
      setLogging(false);
    }
  }

  if (confirmed) {
    return (
      <section className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3 text-emerald-700">
          <CheckCircle2 className="h-7 w-7" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider">
              Analysis confirmed
            </p>
            <h2 className="font-display text-2xl font-bold text-deep">
              Your review is saved
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm text-forest/75">
          Review #{confirmed.id} has been saved to your account.
          Add the confirmed foods to your diary when you are ready.
        </p>

        <div className="mt-5 rounded-2xl bg-ivory p-4">
          <p className="text-2xl font-bold text-deep">
            {Math.round(totals.calories_kcal)} kcal
          </p>
          <p className="mt-1 text-sm text-forest/70">
            {items.length} confirmed food item
            {items.length === 1 ? "" : "s"}
          </p>
        </div>

        {!diarySaved ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-deep">
              Meal type
              <select
                value={diaryMealType}
                onChange={(e) => setDiaryMealType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3 py-2 font-normal"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snacks</option>
              </select>
            </label>

            <label className="text-sm font-semibold text-deep">
              Date
              <input
                type="date"
                value={diaryDate}
                onChange={(e) => setDiaryDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-forest/20 px-3 py-2 font-normal"
              />
            </label>
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
            Meal added to your food diary.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        {!diarySaved && (
          <button
            type="button"
            onClick={addConfirmedToDiary}
            disabled={logging}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            {logging ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Add to food diary
          </button>
        )}

        <button
          type="button"
          onClick={onStartOver}
          className="mt-5 rounded-xl bg-deep px-5 py-3 text-sm font-bold text-white"
        >
          Scan another meal
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-brand">
          BiteWise · Phase 6
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-deep">
          Review your food analysis
        </h2>
        <p className="mt-2 text-sm leading-6 text-forest/70">
          Correct the AI's food names and portions, then match each item
          to the food catalog to calculate nutrition.
        </p>
      </div>

      {mealDescription && (
        <label className="mb-4 block text-sm font-semibold text-deep">
          Meal description
          <input
            value={mealDescription}
            onChange={(e) => setMealDescription(e.target.value)}
            maxLength={500}
            className="mt-1 w-full rounded-xl border border-forest/20 px-3 py-2 font-normal"
          />
        </label>
      )}

      <div className="space-y-4">
        {items.map((item, index) => (
          <article
            key={item.key}
            className="rounded-2xl border border-forest/15 p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-forest/55">
                Food {index + 1} · AI match{" "}
                {Math.round(number(item.confidence) * 100)}%
              </p>

              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={() =>
                  setItems((all) =>
                    all.filter((entry) => entry.key !== item.key)
                  )
                }
                className="rounded-lg p-2 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_130px]">
              <label className="text-sm font-semibold text-deep">
                Food name
                <input
                  value={item.name}
                  onChange={(e) =>
                    updateItem(item.key, {
                      name: e.target.value,
                      foodId: "",
                      options: [],
                      externalOptions: [],
                      nutrition: null,
                      error: "",
                    })
                  }
                  maxLength={160}
                  className="mt-1 w-full rounded-xl border border-forest/20 px-3 py-2 font-normal"
                />
              </label>

              <label className="text-sm font-semibold text-deep">
                Quantity (g)
                <input
                  type="number"
                  min="1"
                  max="10000"
                  step="1"
                  value={item.portionG}
                  onChange={(e) =>
                    updateItem(item.key, {
                      portionG: e.target.value,
                      nutrition: null,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-forest/20 px-3 py-2 font-normal"
                />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => findFood(item)}
                disabled={!item.name.trim() || item.searching}
                className="inline-flex items-center gap-2 rounded-xl border border-brand/40 px-3 py-2 text-sm font-bold text-deep disabled:opacity-50"
              >
                {item.searching ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                {item.searching ? "Searching catalogs…" : "Find food match"}
              </button>

              {item.foodId && (
                <button
                  type="button"
                  onClick={() => recalculate(item)}
                  disabled={
                    item.calculating ||
                    !item.portionG ||
                    number(item.portionG) <= 0
                  }
                  className="rounded-xl bg-ivory px-3 py-2 text-sm font-bold text-deep"
                >
                  {item.calculating ? "Calculating…" : "Recalculate"}
                </button>
              )}
            </div>

            {item.options.length > 0 && (
              <label className="mt-3 block text-sm font-semibold text-deep">
                BiteWise catalog results
                <select
                  value={item.foodId}
                  onChange={(e) =>
                    e.target.value && selectFood(item, e.target.value)
                  }
                  className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3 py-2 font-normal"
                >
                  <option value="">Select a food…</option>
                  {item.options.map((food) => (
                    <option key={food.id} value={food.id}>
                      {food.name}
                      {food.brand ? ` · ${food.brand}` : ""} (
                      {food.calories_kcal} kcal/100 g)
                    </option>
                  ))}
                </select>
              </label>
            )}

            {item.externalOptions.length > 0 && (
              <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/50 p-3">
                <p className="text-sm font-bold text-deep">
                  USDA food database results
                </p>

                <p className="mt-1 text-xs text-forest/65">
                  Import a result to add it to your BiteWise catalog
                  and calculate its nutrition.
                </p>

                <div className="mt-3 space-y-3">
                  {item.externalOptions.map((food) => (
                    <div
                      key={food.source_id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-deep">
                          {food.name}
                        </p>
                        <p className="text-xs text-forest/65">
                          {food.description || "USDA"} ·{" "}
                          {food.calories_kcal} kcal/100 g
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => importAndSelect(item, food)}
                        disabled={Boolean(item.importingSourceId)}
                        className="rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {item.importingSourceId === String(food.source_id) ? (
                          <span className="inline-flex items-center gap-1">
                            <LoaderCircle className="h-3 w-3 animate-spin" />
                            Importing…
                          </span>
                        ) : (
                          "Import & Select"
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {item.error && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {item.error}
              </p>
            )}

            {item.nutrition && (
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-ivory p-3 text-sm sm:grid-cols-5">
                <div>
                  <p className="text-xs text-forest/60">Calories</p>
                  <strong>{item.nutrition.calories_kcal} kcal</strong>
                </div>
                <div>
                  <p className="text-xs text-forest/60">Protein</p>
                  <strong>{item.nutrition.protein_g} g</strong>
                </div>
                <div>
                  <p className="text-xs text-forest/60">Carbs</p>
                  <strong>{item.nutrition.carbohydrates_g} g</strong>
                </div>
                <div>
                  <p className="text-xs text-forest/60">Fat</p>
                  <strong>{item.nutrition.fat_g} g</strong>
                </div>
                <div>
                  <p className="text-xs text-forest/60">Fiber</p>
                  <strong>{item.nutrition.fiber_g} g</strong>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            setItems((all) => [
              ...all,
              {
                key: `${Date.now()}-${all.length}`,
                aiName: "",
                name: "",
                confidence: 0,
                portionG: 100,
                foodId: "",
                options: [],
                externalOptions: [],
                importingSourceId: "",
                nutrition: null,
                searching: false,
                calculating: false,
                error: "",
              },
            ])
          }
          className="inline-flex items-center gap-2 rounded-xl border border-forest/20 px-3 py-2 text-sm font-bold text-deep"
        >
          <Plus className="h-4 w-4" />
          Add food manually
        </button>
      </div>

      <div className="mt-5 rounded-2xl bg-deep p-4 text-white">
        <p className="text-xs font-bold uppercase tracking-wider text-white/65">
          Confirmed nutrition total
        </p>
        <p className="mt-1 text-3xl font-bold">
          {Math.round(totals.calories_kcal)} kcal
        </p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/80">
          <span>Protein {totals.protein_g.toFixed(1)} g</span>
          <span>Carbs {totals.carbohydrates_g.toFixed(1)} g</span>
          <span>Fat {totals.fat_g.toFixed(1)} g</span>
          <span>Fiber {totals.fiber_g.toFixed(1)} g</span>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-forest/65">
        <CircleHelp className="mt-0.5 h-4 w-4 shrink-0" />
        Nutrition is calculated from the selected food catalog records,
        not generated by AI. USDA foods are imported before selection.
        Confirming saves a review record. You can then add it to your food diary.
      </div>

      <button
        type="button"
        onClick={confirm}
        disabled={!ready || saving}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 font-bold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {saving ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Saving review…
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4" />
            Confirm analysis
          </>
        )}
      </button>

      <p className="mt-3 text-center text-xs text-forest/55">
        Every item must be matched to the food catalog before confirmation.
      </p>
    </section>
  );
}
