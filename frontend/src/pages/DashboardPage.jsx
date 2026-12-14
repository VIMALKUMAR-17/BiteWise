import { Camera, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import Alert from "../components/Alert";
import Button, { buttonClasses } from "../components/Button";
import CalorieRing from "../components/CalorieRing";
import MacroBar from "../components/MacroBar";
import RecentMeals from "../components/RecentMeals";
import WeeklyChart from "../components/WeeklyChart";
import WeightCard from "../components/WeightCard";
import { useAuth } from "../hooks/useAuth";
import { useDashboard } from "../hooks/useDashboard";
import { longDate } from "../utils/dates";
import { fmt } from "../utils/format";
import { GOALS, labelFor } from "../utils/profileOptions";

function Skeleton() {
  return (
    <div className="mt-8 grid gap-8" role="status" aria-label="Loading your dashboard">
      <div className="h-72 animate-pulse rounded-3xl bg-forest/10" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="h-64 animate-pulse rounded-2xl bg-forest/10" />
        <div className="h-64 animate-pulse rounded-2xl bg-forest/10" />
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-forest/10" />
      <div className="h-48 animate-pulse rounded-2xl bg-forest/10" />
    </div>
  );
}

function Section({ id, title, children }) {
  return (
    <section aria-labelledby={id} className="mt-8 rounded-2xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6">
      <h2 id={id} className="font-display text-xl font-semibold text-deep">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function DashboardPage() {
  const { profile } = useAuth();
  const { status, today, weekly, error, reload } = useDashboard();
  const firstName = profile.full_name.split(" ")[0];
  const goalText = labelFor(GOALS, profile.fitness_goal).toLowerCase();

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight text-deep">Hello, {firstName}</h1>
      <p className="mt-1 text-forest">
        {today ? `${longDate(today.date)}. ` : ""}Your goal: {goalText}.
      </p>

      {status === "loading" && <Skeleton />}

      {status === "error" && (
        <div className="mt-8 grid max-w-md gap-4">
          <Alert>{error}</Alert>
          <Button onClick={reload} className="justify-self-start">Try again</Button>
        </div>
      )}

      {status === "ready" && today.goals && (
        <>
          <section aria-labelledby="today-heading" className="mt-8 rounded-3xl bg-deep p-6 text-ivory shadow-sm sm:p-8">
            <h2 id="today-heading" className="sr-only">Today</h2>
            <div className="flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
              <CalorieRing consumed={today.consumed.calories} target={today.goals.calorie_target} />
              <div className="w-full text-center sm:text-left">
                <dl className="grid grid-cols-2 gap-6">
                  <div>
                    <dt className="text-sm text-ivory/80">Eaten</dt>
                    <dd className="font-display text-3xl font-bold tabular-nums">{fmt(today.consumed.calories)} <span className="text-base font-medium text-ivory/80">kcal</span></dd>
                  </div>
                  <div>
                    <dt className="text-sm text-ivory/80">Daily target</dt>
                    <dd className="font-display text-3xl font-bold tabular-nums">{fmt(today.goals.calorie_target)} <span className="text-base font-medium text-ivory/80">kcal</span></dd>
                  </div>
                </dl>
                <p className="mt-6 text-sm text-ivory/85">
                  {today.meal_count === 0 ? "Nothing logged today yet." : `${today.meal_count} ${today.meal_count === 1 ? "meal" : "meals"} logged today.`}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">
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
          </section>

          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <section aria-labelledby="macros-heading" className="min-w-0 rounded-2xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6">
              <h2 id="macros-heading" className="font-display text-xl font-semibold text-deep">Nutrients today</h2>
              <div className="mt-5 grid gap-5">
                <MacroBar label="Protein" consumed={today.consumed.protein_g} target={today.goals.protein_g} overIsFine />
                <MacroBar label="Carbohydrates" consumed={today.consumed.carbs_g} target={today.goals.carbs_g} />
                <MacroBar label="Fat" consumed={today.consumed.fat_g} target={today.goals.fat_g} />
                <MacroBar label="Fiber" consumed={today.consumed.fiber_g} target={today.goals.fiber_g} overIsFine />
                <MacroBar label="Water" consumed={today.water.consumed_ml} target={today.water.target_ml} unit="ml" overIsFine />
              </div>
            </section>
            <WeightCard weight={today.weight} />
          </div>

          <Section id="week-heading" title="Last 7 days">
            {weekly && <WeeklyChart weekly={weekly} />}
          </Section>

          <Section id="recent-heading" title="Recent meals">
            <RecentMeals meals={today.recent_meals} />
          </Section>
        </>
      )}

      {status === "ready" && !today.goals && (
        <div className="mt-8 max-w-md"><Alert>Your daily targets are not ready yet. Finish your profile to see them.</Alert></div>
      )}
    </div>
  );
}
