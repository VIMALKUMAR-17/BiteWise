import { useState } from "react";
import { ArrowRight, Camera, CheckCircle2, Droplets, Plus, Sparkles } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import Alert from "../components/Alert";
import Button, { buttonClasses } from "../components/Button";
import CalorieRing from "../components/CalorieRing";
import MacroBar from "../components/MacroBar";
import PageHeader from "../components/PageHeader";
import RecentMeals from "../components/RecentMeals";
import { HeroCard, SurfaceCard } from "../components/SurfaceCard";
import WeeklyChart from "../components/WeeklyChart";
import WeightCard from "../components/WeightCard";
import { useAuth } from "../hooks/useAuth";
import { useDashboard } from "../hooks/useDashboard";
import { longDate } from "../utils/dates";
import { fmt } from "../utils/format";
import { GOALS, labelFor } from "../utils/profileOptions";

function Skeleton() {
  return (
    <div className="mt-8 grid gap-6" role="status" aria-label="Loading your dashboard">
      <div className="h-72 animate-pulse rounded-3xl bg-sage/45" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-3xl bg-sage/45 lg:col-span-7" />
        <div className="h-72 animate-pulse rounded-3xl bg-sage/45 lg:col-span-5" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-3xl bg-sage/45 lg:col-span-7" />
        <div className="h-72 animate-pulse rounded-3xl bg-sage/45 lg:col-span-5" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { profile } = useAuth();
  const location = useLocation();
  const { status, today, weekly, error, reload } = useDashboard();
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const justOnboarded = Boolean(location.state?.justOnboarded) && !welcomeDismissed;
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || "";
  const goalText = labelFor(GOALS, profile?.fitness_goal).toLowerCase();

  const waterConsumed = today?.water?.consumed_ml ?? 0;
  const waterTarget = today?.water?.target_ml ?? today?.goals?.water_ml ?? 0;
  const waterPct = waterTarget > 0 ? Math.min(Math.round((waterConsumed / waterTarget) * 100), 100) : 0;
  const waterRemaining = Math.max(0, waterTarget - waterConsumed);

  return (
    <div>
      <PageHeader
        eyebrow="Nutrition Command Center"
        title={firstName ? `Hello, ${firstName}` : "Hello"}
        subtitle={`${today ? `${longDate(today.date)} · ` : ""}Your goal: ${goalText}.`}
      />

      {status === "ready" && today.goals && justOnboarded && (
        <section
          aria-labelledby="onboarding-targets-heading"
          className="mt-6 rounded-3xl border border-brand/40 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="rounded-2xl bg-sage/55 p-2.5 text-deep">
                <CheckCircle2 className="h-5 w-5 text-brand" aria-hidden="true" />
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-brand">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Setup complete
                </p>
                <h2 id="onboarding-targets-heading" className="mt-1 font-display text-xl font-bold text-deep">
                  Your daily nutrition plan is ready
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Here are your starting daily estimates based on your profile. They are general wellness estimates, not medical advice.
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setWelcomeDismissed(true)}
              className="min-h-[44px]"
            >
              Dismiss
            </Button>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Calories", `${fmt(today.goals.calorie_target)} kcal`],
              ["Protein", `${fmt(today.goals.protein_g)} g`],
              ["Carbs", `${fmt(today.goals.carbs_g)} g`],
              ["Fat", `${fmt(today.goals.fat_g)} g`],
              ["Fiber", `${fmt(today.goals.fiber_g)} g`],
              ["Water", `${fmt(today.goals.water_ml)} ml`],
            ].map(([term, val]) => (
              <div key={term} className="rounded-2xl border border-sage/75 bg-ivory/75 p-3">
                <dt className="text-xs font-semibold text-muted">{term}</dt>
                <dd className="mt-1 font-display text-lg font-bold tabular-nums text-deep">{val}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm text-forest">
            <strong className="text-deep">What to do next: </strong>
            Snap your next meal in the AI Scanner, log a food manually in your Diary, or check how these targets were calculated in Profile.
          </p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <Link to="/scanner" className={buttonClasses({ variant: "primary", size: "sm", className: "min-h-[44px]" })}>
              Scan your first meal
            </Link>
            <Link to="/diary" className={buttonClasses({ variant: "secondary", size: "sm", className: "min-h-[44px]" })}>
              Open Food Diary
            </Link>
            <Link to="/profile" className={buttonClasses({ variant: "subtle", size: "sm", className: "min-h-[44px]" })}>
              View target math
            </Link>
          </div>
        </section>
      )}

      {status === "loading" && <Skeleton />}

      {status === "error" && (
        <div className="mt-8 grid max-w-md gap-4">
          <Alert>{error}</Alert>
          <Button onClick={reload} className="justify-self-start">Try again</Button>
        </div>
      )}

      {status === "ready" && today.goals && (
        <div className="mt-7 space-y-7">
          {/* Primary Command Center Hero */}
          <HeroCard aria-labelledby="today-heading" className="p-6 sm:p-8">
            <h2 id="today-heading" className="sr-only">Today</h2>
            <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:gap-10">
              <CalorieRing consumed={today.consumed.calories} target={today.goals.calorie_target} />

              <div className="w-full flex-1 text-center lg:text-left">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                  Daily Nutrition Summary
                </p>

                <dl className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/12 bg-white/8 px-4 py-3">
                    <dt className="text-xs text-sage">Eaten</dt>
                    <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                      {fmt(today.consumed.calories)}{" "}
                      <span className="text-sm font-medium text-sage">kcal</span>
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-white/12 bg-white/8 px-4 py-3">
                    <dt className="text-xs text-sage">Daily target</dt>
                    <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-white sm:text-3xl">
                      {fmt(today.goals.calorie_target)}{" "}
                      <span className="text-sm font-medium text-sage">kcal</span>
                    </dd>
                  </div>
                  <div className="col-span-2 rounded-2xl border border-white/12 bg-white/8 px-4 py-3 sm:col-span-1">
                    <dt className="text-xs text-sage">Macro balance</dt>
                    <dd className="mt-1 font-display text-sm font-bold leading-snug tabular-nums text-white sm:text-base">
                      {fmt(today.consumed.protein_g)}g P · {fmt(today.consumed.carbs_g)}g C · {fmt(today.consumed.fat_g)}g F
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-col items-center justify-between gap-4 border-t border-white/12 pt-5 sm:flex-row">
                  <p className="text-sm text-ivory/90">
                    {today.meal_count === 0
                      ? "Nothing logged today yet."
                      : `${today.meal_count} ${today.meal_count === 1 ? "meal" : "meals"} logged today.`}
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <Link to="/scanner" className={buttonClasses({ variant: "hero" })}>
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      Scan a meal
                    </Link>
                    <Link to="/diary" className={buttonClasses({ variant: "heroOutline" })}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Log food
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </HeroCard>

          {/* Macros Progress + Weight & Hydration Overview */}
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <SurfaceCard aria-labelledby="macros-heading" className="min-w-0 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                    Macro breakdown
                  </p>
                  <h2 id="macros-heading" className="mt-1 font-display text-xl font-bold text-deep">
                    Nutrients today
                  </h2>
                </div>
                <Link
                  to="/diary"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand transition hover:text-deep"
                >
                  Open diary
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-5 grid gap-5">
                <MacroBar label="Protein" consumed={today.consumed.protein_g} target={today.goals.protein_g} overIsFine />
                <MacroBar label="Carbohydrates" consumed={today.consumed.carbs_g} target={today.goals.carbs_g} />
                <MacroBar label="Fat" consumed={today.consumed.fat_g} target={today.goals.fat_g} />
                <MacroBar label="Fiber" consumed={today.consumed.fiber_g} target={today.goals.fiber_g} overIsFine />
                <MacroBar label="Water" consumed={today.water.consumed_ml} target={today.water.target_ml} unit="ml" overIsFine />
              </div>
            </SurfaceCard>

            <div className="grid gap-6 lg:col-span-5">
              <WeightCard weight={today.weight} />

              <SurfaceCard aria-labelledby="hydration-overview-heading">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                      Daily hydration
                    </p>
                    <h2 id="hydration-overview-heading" className="mt-1 font-display text-xl font-bold text-deep">
                      Hydration overview
                    </h2>
                  </div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-sage/55 text-brand">
                    <Droplets className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2 tabular-nums">
                  <p className="font-display text-3xl font-extrabold text-deep">
                    {waterPct}% <span className="text-sm font-semibold text-muted">of daily goal</span>
                  </p>
                  <p className="text-xs font-semibold text-forest">
                    {waterRemaining > 0 ? `${fmt(waterRemaining)} ml left` : "Target reached"}
                  </p>
                </div>

                <div className="mt-4 flex justify-end">
                  <Link
                    to="/tracking"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand transition hover:text-deep"
                  >
                    Log water & weight
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </SurfaceCard>
            </div>
          </div>

          {/* Weekly Nutrition Chart & Recent Meals */}
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <SurfaceCard aria-labelledby="week-heading" className="min-w-0 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                    Weekly cadence
                  </p>
                  <h2 id="week-heading" className="mt-1 font-display text-xl font-bold text-deep">
                    Last 7 days
                  </h2>
                </div>
                <Link
                  to="/analytics"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand transition hover:text-deep"
                >
                  Full analytics
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-4">{weekly && <WeeklyChart weekly={weekly} />}</div>
            </SurfaceCard>

            <SurfaceCard aria-labelledby="recent-heading" className="min-w-0 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                    Latest entries
                  </p>
                  <h2 id="recent-heading" className="mt-1 font-display text-xl font-bold text-deep">
                    Recent meals
                  </h2>
                </div>
                <Link
                  to="/diary"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand transition hover:text-deep"
                >
                  All meals
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-4">
                <RecentMeals meals={today.recent_meals} />
              </div>
            </SurfaceCard>
          </div>
        </div>
      )}

      {status === "ready" && !today.goals && (
        <div className="mt-8 max-w-md"><Alert>Your daily targets are not ready yet. Finish your profile to see them.</Alert></div>
      )}
    </div>
  );
}
