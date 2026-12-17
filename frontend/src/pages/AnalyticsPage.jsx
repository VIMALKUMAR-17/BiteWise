import { useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, CalendarDays, Flame, Target } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Alert from "../components/Alert";
import Button from "../components/Button";
import { fetchInsights } from "../services/dashboard";
import { errorMessage } from "../services/api";
import { fmt } from "../utils/format";

function isoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDate(date) {
  if (!date) return "";
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StatCard({ icon: Icon, label, value, detail }) {
  return (
    <article className="min-w-0 rounded-3xl border border-sage bg-white p-5 shadow-xs">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-brand">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <p className="mt-3 break-words font-display text-3xl font-extrabold tabular-nums text-deep">
        {value}
      </p>
      {detail && (
        <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
      )}
    </article>
  );
}

function Panel({ title, children, className = "" }) {
  return (
    <section
      className={`min-w-0 rounded-3xl border border-sage bg-white p-5 shadow-xs sm:p-6 ${className}`}
    >
      <h2 className="font-display text-lg font-bold text-deep">{title}</h2>
      <div className="mt-4 min-w-0">{children}</div>
    </section>
  );
}

function EmptyState({ children }) {
  return (
    <p className="rounded-2xl border border-sage/75 bg-ivory/80 px-4 py-10 text-center text-sm leading-6 text-muted">
      {children}
    </p>
  );
}

function LoadingSkeleton() {
  return (
    <div className="mt-8 space-y-6" role="status" aria-live="polite" aria-label="Loading analytics">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-32 animate-pulse rounded-3xl bg-sage/50"
          />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className={`h-80 animate-pulse rounded-3xl bg-sage/50 ${
              item === 3 ? "xl:col-span-2" : ""
            }`}
          />
        ))}
      </div>
      <span className="sr-only">Loading your nutrition analytics...</span>
    </div>
  );
}

const MEAL_LABELS = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snacks",
};

const TOOLTIP_STYLE = {
  borderRadius: 14,
  border: "1px solid #DDE6D9",
  backgroundColor: "#FFFFFF",
  color: "#123D2B",
  fontSize: 12,
};

export default function AnalyticsPage() {
  const [range, setRange] = useState(30);
  const [report, setReport] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  const dates = useMemo(() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - (range - 1));

    return {
      start: isoDate(start),
      end: isoDate(end),
    };
  }, [range]);

  async function load() {
    setStatus("loading");
    setError("");

    try {
      const data = await fetchInsights(dates.start, dates.end);
      setReport(data);
      setStatus("ready");
    } catch (err) {
      setError(errorMessage(err));
      setStatus("error");
    }
  }

  useEffect(() => {
    load();
  }, [dates.start, dates.end]);

  const chartDays =
    report?.days?.map((day) => ({
      ...day,
      label: new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
      target_calories: report.calorie_target ?? null,
    })) ?? [];

  const averageCalories = report?.summary?.avg_calories;
  const adherence = report?.target_adherence;
  const daysLogged = report?.summary?.days_logged ?? 0;
  const adherenceDays = adherence?.days_logged ?? 0;
  const maxMealCalories = Math.max(
    ...(report?.meal_breakdown?.map((meal) => meal.calories) ?? []),
    1
  );

  return (
    <div className="min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>Nutrition Analytics</span>
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">
            Nutrition analytics
          </h1>
          <p className="mt-2 text-sm text-forest">
            Understand your food diary trends and daily targets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Analytics date range"
          >
            {[7, 30, 90].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRange(days)}
                aria-pressed={range === days}
                className={`min-h-11 cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition ${
                  range === days
                    ? "bg-deep text-ivory shadow-xs"
                    : "border border-sage bg-white text-deep hover:border-brand hover:bg-ivory"
                }`}
              >
                {days} days
              </button>
            ))}
          </div>

          <Button
            variant="subtle"
            onClick={load}
            disabled={status === "loading"}
            className="min-h-11"
          >
            {status === "loading" ? "Loading..." : "Refresh"}
          </Button>
        </div>
      </div>

      {status === "loading" && <LoadingSkeleton />}

      {status === "error" && (
        <div className="mt-8 max-w-xl">
          <Alert>{error}</Alert>
          <Button onClick={load} className="mt-3 min-h-11">
            Try again
          </Button>
        </div>
      )}

      {status === "ready" && report && (
        <>
          <p className="mt-5 flex flex-wrap items-center gap-2 text-xs text-forest/75">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {formatDate(report.start)} - {formatDate(report.end)}
            </span>
            <span aria-hidden="true">|</span>
            <span>
              {daysLogged} {daysLogged === 1 ? "day" : "days"} with food logged
            </span>
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={Flame}
              label="Average calories"
              value={
                averageCalories == null
                  ? "-"
                  : `${fmt(averageCalories)} kcal`
              }
              detail={
                report.calorie_target
                  ? `Daily target: ${fmt(report.calorie_target)} kcal`
                  : "Complete your profile to set a target"
              }
            />

            <StatCard
              icon={Activity}
              label="Average protein"
              value={
                report.summary.avg_protein_g == null
                  ? "-"
                  : `${fmt(report.summary.avg_protein_g)} g`
              }
              detail="Per logged day"
            />

            <StatCard
              icon={Target}
              label="Calorie target adherence"
              value={
                adherence?.percentage == null
                  ? "-"
                  : `${fmt(adherence.percentage)}%`
              }
              detail={
                adherenceDays === 0
                  ? "No logged days to evaluate yet"
                  : `${adherence.days_at_or_below_calorie_target} of ${adherenceDays} logged ${
                      adherenceDays === 1 ? "day" : "days"
                    } at or below target`
              }
            />

            <StatCard
              icon={CalendarDays}
              label="Days logged"
              value={`${daysLogged}/${report.summary.total_days}`}
              detail="Days with at least one meal"
            />
          </div>

          <div className="mt-6 grid min-w-0 gap-5 xl:grid-cols-2">
            <Panel title="Daily calories vs target">
              {chartDays.some((day) => day.meal_count > 0) ? (
                <>
                  <div
                    className="h-64 w-full min-w-0 sm:h-72"
                    role="img"
                    aria-label="Daily calories eaten compared with calorie target. The same numbers are in the table below."
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={chartDays}
                        margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                      >
                        <CartesianGrid stroke="#DDE6D9" strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 12, fill: "#1A4733" }}
                          minTickGap={24}
                        />
                        <YAxis tick={{ fontSize: 12, fill: "#1A4733" }} width={48} />
                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={(value, name) => [
                            `${fmt(value)} kcal`,
                            name,
                          ]}
                        />
                        <Legend />
                        {report.calorie_target && (
                          <Line
                            type="monotone"
                            dataKey="target_calories"
                            name="Daily target"
                            stroke="#D99A35"
                            strokeWidth={2}
                            strokeDasharray="5 5"
                            dot={false}
                            isAnimationActive={false}
                          />
                        )}
                        <Line
                          type="monotone"
                          dataKey="calories"
                          name="Calories eaten"
                          stroke="#123D2B"
                          strokeWidth={2.5}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <table className="sr-only">
                    <caption>Daily calories versus target</caption>
                    <thead>
                      <tr><th>Date</th><th>Calories eaten</th><th>Daily target</th></tr>
                    </thead>
                    <tbody>
                      {chartDays.map((day) => (
                        <tr key={day.date}>
                          <td>{day.label}</td>
                          <td>{day.meal_count > 0 ? `${fmt(day.calories)} kcal` : "no meals logged"}</td>
                          <td>{day.target_calories ? `${fmt(day.target_calories)} kcal` : "not set"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : (
                <EmptyState>Log meals to see your calorie trend.</EmptyState>
              )}
            </Panel>

            <Panel title="Daily macronutrients">
              {chartDays.some((day) => day.meal_count > 0) ? (
                <>
                  <div
                    className="h-64 w-full min-w-0 sm:h-72"
                    role="img"
                    aria-label="Daily protein, carbohydrate and fat intake in grams. The same numbers are in the table below."
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartDays}
                        margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                      >
                        <CartesianGrid stroke="#DDE6D9" strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 12, fill: "#1A4733" }}
                          minTickGap={24}
                        />
                        <YAxis tick={{ fontSize: 12, fill: "#1A4733" }} width={42} />
                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={(value, name) => [
                            `${fmt(value)} g`,
                            name,
                          ]}
                        />
                        <Legend />
                        <Bar
                          dataKey="protein_g"
                          name="Protein (g)"
                          fill="#123D2B"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="carbs_g"
                          name="Carbs (g)"
                          fill="#D99A35"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="fat_g"
                          name="Fat (g)"
                          fill="#28734B"
                          radius={[5, 5, 0, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <table className="sr-only">
                    <caption>Daily macronutrient totals</caption>
                    <thead>
                      <tr><th>Date</th><th>Protein (g)</th><th>Carbs (g)</th><th>Fat (g)</th></tr>
                    </thead>
                    <tbody>
                      {chartDays.map((day) => (
                        <tr key={day.date}>
                          <td>{day.label}</td>
                          <td>{fmt(day.protein_g)}</td>
                          <td>{fmt(day.carbs_g)}</td>
                          <td>{fmt(day.fat_g)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : (
                <EmptyState>Log meals to see your macro trends.</EmptyState>
              )}
            </Panel>

            <Panel title="Nutrition totals for this period">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  ["Calories", report.nutrient_totals.calories, "kcal"],
                  ["Protein", report.nutrient_totals.protein_g, "g"],
                  ["Carbohydrates", report.nutrient_totals.carbs_g, "g"],
                  ["Fat", report.nutrient_totals.fat_g, "g"],
                  ["Fiber", report.nutrient_totals.fiber_g, "g"],
                ].map(([label, value, unit]) => (
                  <div key={label} className="min-w-0 rounded-2xl border border-sage/80 bg-ivory/80 p-4">
                    <p className="text-xs font-semibold text-muted">{label}</p>
                    <p className="mt-1 break-words font-display text-xl font-extrabold tabular-nums text-deep">
                      {fmt(value)}{" "}
                      <span className="text-xs font-medium text-muted">{unit}</span>
                    </p>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Meal type breakdown">
              {report.meal_breakdown.length ? (
                <div className="space-y-5">
                  {report.meal_breakdown.map((meal) => (
                    <div key={meal.meal_type}>
                      <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
                        <span className="font-semibold capitalize text-deep">
                          {MEAL_LABELS[meal.meal_type] || meal.meal_type}
                        </span>
                        <span className="tabular-nums text-forest">
                          {fmt(meal.calories)} kcal - {meal.meal_count}{" "}
                          {meal.meal_count === 1 ? "meal" : "meals"}
                        </span>
                      </div>
                      <div
                        className="h-2.5 overflow-hidden rounded-full bg-forest/10"
                        role="progressbar"
                        aria-label={`${MEAL_LABELS[meal.meal_type] || meal.meal_type} calorie share`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(
                          (meal.calories / maxMealCalories) * 100
                        )}
                        aria-valuetext={`${fmt(meal.calories)} kcal across ${meal.meal_count} ${meal.meal_count === 1 ? "meal" : "meals"}`}
                      >
                        <div
                          className="h-full rounded-full bg-forest"
                          style={{
                            width: `${Math.max(
                              2,
                              (meal.calories / maxMealCalories) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState>No meals logged in this period.</EmptyState>
              )}
            </Panel>

            <Panel title="Most frequently logged foods" className="xl:col-span-2">
              {report.top_foods.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[460px] text-left text-sm">
                    <caption className="sr-only">Most frequently logged foods</caption>
                    <thead className="border-b border-forest/15 text-xs uppercase tracking-wide text-muted">
                      <tr>
                        <th scope="col" className="py-3 pr-4">Food</th>
                        <th scope="col" className="py-3 pr-4 text-right">Times logged</th>
                        <th scope="col" className="py-3 pr-4 text-right">Total quantity</th>
                        <th scope="col" className="py-3 text-right">Total calories</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.top_foods.map((food) => (
                        <tr
                          key={food.food_name}
                          className="border-b border-forest/10 last:border-0"
                        >
                          <td className="py-3 pr-4 font-semibold text-deep">
                            {food.food_name}
                          </td>
                          <td className="py-3 pr-4 text-right tabular-nums">
                            {food.times_logged}
                          </td>
                          <td className="py-3 pr-4 text-right tabular-nums">
                            {fmt(food.quantity_g)} g
                          </td>
                          <td className="py-3 text-right tabular-nums">
                            {fmt(food.calories)} kcal
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState>
                  Your frequently logged foods will appear here.
                </EmptyState>
              )}
            </Panel>
          </div>

          <p className="mt-5 text-xs leading-5 text-muted">
            Analytics are calculated from foods saved in your BiteWise diary. A
            day is counted as within target when its recorded calories are at
            or below your current daily calorie target. These summaries are for
            general tracking, not medical advice.
          </p>
        </>
      )}
    </div>
  );
}
