import Alert from "./Alert";
import { fmt } from "../utils/format";

const signed = (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${fmt(Math.abs(n))}`;

/** The daily targets and the arithmetic behind them, so nothing feels like a black box. */
export default function TargetsPanel({ status, goals, error }) {
  if (status === "error") return <Alert>{error}</Alert>;
  if (!goals) return <div className="h-64 animate-pulse rounded-2xl bg-forest/10" aria-label="Loading targets" role="status" />;

  const items = [
    ["Calories", `${fmt(goals.calorie_target)} kcal`],
    ["Protein", `${fmt(goals.protein_g)} g`],
    ["Carbs", `${fmt(goals.carbs_g)} g`],
    ["Fat", `${fmt(goals.fat_g)} g`],
    ["Fiber", `${fmt(goals.fiber_g)} g`],
    ["Water", `${fmt(goals.water_ml)} ml`],
  ];
  const { macro_percent: pc } = goals;

  return (
    <section aria-labelledby="targets-heading" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-forest/10">
      <h2 id="targets-heading" className="font-display text-xl font-semibold text-deep">Your daily targets</h2>
      <p className="mt-1 text-sm text-forest/85">General estimates. They update every time you save your profile.</p>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
        {items.map(([term, value]) => (
          <div key={term}>
            <dt className="text-sm text-forest/80">{term}</dt>
            <dd className="font-display text-xl font-semibold tabular-nums text-deep">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-forest/85">
        Calories split: {pc.protein}% protein, {pc.carbs}% carbs, {pc.fat}% fat.
      </p>

      <h3 className="mt-6 font-display text-base font-semibold text-deep">How we worked this out</h3>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-forest">
        <li>
          Resting energy (BMR): <strong className="text-deep">{fmt(goals.bmr_kcal)} kcal</strong>, from the Mifflin-St Jeor equation using your age, gender, height and weight.
        </li>
        <li>
          Daily energy use: BMR × {goals.activity_multiplier} for your activity level = <strong className="text-deep">{fmt(goals.tdee_kcal)} kcal</strong>.
        </li>
        <li>
          {goals.adjustment_kcal === 0 ? "No adjustment for your goal" : `Goal adjustment of ${signed(goals.adjustment_kcal)} kcal`}, giving a target of{" "}
          <strong className="text-deep">{fmt(goals.calorie_target)} kcal</strong>.
        </li>
      </ol>

      {goals.notes.length > 0 && (
        <div className="mt-4 grid gap-2">
          {goals.notes.map((n) => (
            <Alert key={n.code} kind="warning">{n.message}</Alert>
          ))}
        </div>
      )}

      <p className="mt-5 text-xs leading-relaxed text-forest/80">
        These are estimates, not medical advice. If you have a health condition, are pregnant or breastfeeding, or are under 18, check your targets with a doctor or registered dietitian.
      </p>
    </section>
  );
}
