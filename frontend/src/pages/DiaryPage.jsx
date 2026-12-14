
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
  Utensils,
  Database,
} from "lucide-react";

import {
  searchFoods,
  searchUSDAFoods,
  importUSDAFood,
} from "../services/foods";

import { createMeal, deleteMeal, fetchMeals } from "../services/meals";
import { errorMessage } from "../services/api";
import { MEAL_LABELS, fmt, fmt1 } from "../utils/format";

const today = () => new Date().toLocaleDateString("en-CA");
const TYPES = ["breakfast", "lunch", "dinner", "snack"];

export default function DiaryPage() {
  const [date, setDate] = useState(today);
  const [meals, setMeals] = useState([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [mealType, setMealType] = useState("breakfast");

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState("");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setMeals(await fetchMeals(date));
    } catch (err) {
      setError(errorMessage(err) || "Could not load your diary.");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  // Search both the local catalog and USDA.
  async function search(event) {
    event.preventDefault();

    const searchQuery = query.trim();
    if (!searchQuery) return;

    setSearching(true);
    setError("");
    setNotice("");
    setResults([]);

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

        setNotice(
          "USDA search is temporarily unavailable. Showing local foods."
        );
      }

      setResults([...taggedLocal, ...externalResults]);

      if (!taggedLocal.length && !externalResults.length) {
        setNotice("No matching foods found. Try another search.");
      }
    } catch (err) {
      setError(errorMessage(err) || "Food search failed.");
    } finally {
      setSearching(false);
    }
  }

  // Add an existing BiteWise food.
  function addFood(food) {
    setSelected((items) =>
      items.some((item) => item.id === food.id)
        ? items
        : [
            ...items,
            {
              id: food.id,
              name: food.name,
              quantity_g: "100",
            },
          ]
    );

    setNotice(`${food.name} added to your meal draft.`);
  }

  // Import a USDA food, then add its permanent database ID.
  async function handleUSDAImport(food) {
    if (importing) return;

    setImporting(food.source_id);
    setError("");
    setNotice("");

    try {
      const response = await importUSDAFood(food.source_id);

      if (!response.food?.id) {
        throw new Error("Imported food did not return a valid ID.");
      }

      addFood(response.food);

      setNotice(
        `${response.food.name} ${response.created ? "imported and added" : "added from your existing catalog"}.`
      );
    } catch (err) {
      setError(errorMessage(err) || "Could not import this USDA food.");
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
      setError("Enter a quantity between 0.1 g and 10000 g for every food.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await createMeal({
        meal_type: mealType,
        date,
        items: selected.map((item) => ({
          food_id: item.id,
          quantity_g: Number(item.quantity_g),
        })),
      });

      setSelected([]);
      setResults([]);
      setQuery("");
      setNotice("Meal saved to your diary.");

      await load();
    } catch (err) {
      setError(errorMessage(err) || "Could not save this meal.");
    } finally {
      setSaving(false);
    }
  }

  async function removeMeal(id) {
    if (!window.confirm("Delete this meal and its food entries?")) return;

    try {
      await deleteMeal(id);
      setMeals((all) => all.filter((meal) => meal.id !== id));
      setNotice("Meal deleted.");
    } catch (err) {
      setError(errorMessage(err) || "Could not delete this meal.");
    }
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
        {
          calories: 0,
          protein_g: 0,
          carbs_g: 0,
          fat_g: 0,
          fiber_g: 0,
        }
      ),
    [meals]
  );

  return (
    <div className="w-full min-w-0">
      <header className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-brand">
          BiteWise · Phase 7
        </p>

        <h1 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">
          Food diary
        </h1>

        <p className="mt-2 text-sm text-forest/75">
          Add foods to breakfast, lunch, dinner or snacks and keep your daily
          nutrition history.
        </p>
      </header>

      {/* Daily nutrition */}
      <section className="mb-6 rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-brand" />
          <h2 className="font-display text-lg font-bold text-deep">
            Your day
          </h2>
        </div>

        <input
          aria-label="Diary date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-base sm:w-auto"
        />

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ["Calories", `${fmt(totals.calories)} kcal`],
            ["Protein", `${fmt1(totals.protein_g)} g`],
            ["Carbs", `${fmt1(totals.carbs_g)} g`],
            ["Fat", `${fmt1(totals.fat_g)} g`],
            ["Fiber", `${fmt1(totals.fiber_g)} g`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-ivory p-3">
              <p className="text-xs text-forest/65">{label}</p>
              <p className="mt-1 font-display text-lg font-bold text-deep">
                {value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Meal search and selection */}
      <section className="mb-6 rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5 text-brand" />
          <h2 className="font-display text-lg font-bold text-deep">
            Log a meal
          </h2>
        </div>

        <label className="block text-sm font-semibold text-deep">
          Meal type

          <select
            value={mealType}
            onChange={(event) => setMealType(event.target.value)}
            className="mt-1 w-full rounded-xl border border-forest/20 bg-white px-3 py-2.5 text-base font-normal"
          >
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {MEAL_LABELS[type]}
              </option>
            ))}
          </select>
        </label>

        <form onSubmit={search} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search food, e.g. idli or banana"
            className="min-w-0 flex-1 rounded-xl border border-forest/20 px-3 py-2.5 text-base"
          />

          <button
            disabled={searching || !query.trim()}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-deep px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {searching ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Search
          </button>
        </form>

        {/* Search results */}
        {results.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-deep">
                Search results
              </h3>
              <span className="text-xs text-forest/60">
                {results.length} foods found
              </span>
            </div>

            <div className="divide-y divide-forest/10 rounded-xl border border-forest/10">
              {results.map((food) => (
                <div
                  key={
                    food.isExternal
                      ? `usda-${food.source_id}`
                      : `local-${food.id}`
                  }
                  className="flex flex-wrap items-center justify-between gap-3 p-3 sm:flex-nowrap"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-deep">
                      {food.name}
                    </p>

                    <p className="text-xs text-forest/65">
                      {food.calories_kcal} kcal / 100 g
                    </p>

                    <span className="mt-1 inline-flex min-w-0 max-w-full items-center gap-1 break-words text-[11px] font-medium text-forest/65">
                      {food.isExternal ? (
                        <>
                          <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 break-words">USDA · {food.description}</span>
                        </>
                      ) : (
                        "BiteWise catalog"
                      )}
                    </span>
                  </div>

                  {food.isExternal ? (
                    <button
                      type="button"
                      disabled={Boolean(importing)}
                      onClick={() => handleUSDAImport(food)}
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg bg-brand px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {importing === food.source_id ? (
                        <span className="inline-flex items-center gap-1">
                          <LoaderCircle className="h-3 w-3 animate-spin" />
                          Importing
                        </span>
                      ) : (
                        "Import & Add"
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addFood(food)}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-brand/40 px-4 py-2 text-xs font-bold text-deep hover:bg-brand/5"
                    >
                      Add
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Selected meal items */}
        {selected.length > 0 && (
          <div className="mt-5 rounded-2xl bg-ivory p-4">
            <h3 className="font-semibold text-deep">Meal items</h3>

            <div className="mt-3 space-y-3">
              {selected.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
                  <span className="min-w-[140px] flex-1 truncate text-sm font-medium text-deep">
                    {item.name}
                  </span>

                  <label className="flex items-center gap-2 text-xs text-forest">
                    g

                    <input
                      aria-label={`${item.name} quantity in grams`}
                      type="number"
                      min="0.1"
                      max="10000"
                      step="0.1"
                      value={item.quantity_g}
                      onChange={(event) =>
                        updateQuantity(item.id, event.target.value)
                      }
                      className="w-24 rounded-lg border border-forest/20 bg-white px-2.5 py-2 text-base text-deep"
                    />
                  </label>

                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() =>
  		     setSelected((all) =>
    		      all.filter((selectedItem) => selectedItem.id !== item.id)
                     )
		    }
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={saveMeal}
              disabled={saving}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Save {MEAL_LABELS[mealType]}
            </button>
          </div>
        )}
      </section>

      {/* Existing diary meals */}
      <section className="rounded-3xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Utensils className="h-5 w-5 text-brand" />
          <h2 className="font-display text-lg font-bold text-deep">
            Meals logged
          </h2>
        </div>

        {error && (
          <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        {notice && (
          <p role="status" className="mb-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}

        {loading ? (
          <div className="flex justify-center py-8">
            <LoaderCircle className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : meals.length === 0 ? (
          <p className="rounded-xl bg-ivory px-4 py-8 text-center text-sm text-forest/75">
            No meals logged for this date yet.
          </p>
        ) : (
          <div className="space-y-3">
            {meals.map((meal) => (
              <article
                key={meal.id}
                className="rounded-2xl border border-forest/10 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-deep">
                      {MEAL_LABELS[meal.meal_type]}
                    </h3>

                    <p className="mt-1 text-sm text-forest/70">
                      {meal.entries
                        .map(
                          (entry) =>
                            `${entry.food_name} · ${fmt1(entry.quantity_g)} g`
                        )
                        .join(", ")}
                    </p>

                    <p className="mt-2 text-sm font-bold text-deep">
                      {fmt(meal.totals.calories)} kcal
                      <span className="font-normal text-forest/65">
                        {" "}· Protein {fmt1(meal.totals.protein_g)} g
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeMeal(meal.id)}
                    aria-label={`Delete ${MEAL_LABELS[meal.meal_type]}`}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
