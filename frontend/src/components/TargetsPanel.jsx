import Alert from "./Alert";
import { fmt } from "../utils/format";

const signed = (n) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${fmt(Math.abs(n))}`;

/** The daily targets and the arithmetic behind them, so nothing feels like a black box. */
export default function TargetsPanel({ status, goals, error }) {
  if (status === "error") return <Alert>{error}</Alert>;
  if (!goals) return <div className="h-64 animate-pulse rounded-3xl bg-sage/50" aria-label="Loading targets" role="status" />;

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
    <section aria-labelledby="targets-heading" className="rounded-3xl border border-sage bg-white p-5 shadow-xs sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Target calibration</p>
      <h2 id="targets-heading" className="mt-1 font-display text-xl font-bold text-deep">
        Your daily targets
      </h2>
      <p className="mt-1 text-sm text-muted">General estimates. They update every time you save your profile.</p>

      <dl className="mt-5 grid grid-cols-2 gap-3">
        {items.map(([term, value]) => (
          <div key={term} className="rounded-2xl border border-sage/75 bg-ivory/65 px-3.5 py-2.5">
            <dt className="text-xs font-semibold text-muted">{term}</dt>
            <dd className="mt-0.5 font-display text-lg font-bold tabular-nums text-deep">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm tabular-nums text-muted">
        Calories split: {pc.protein}% protein, {pc.carbs}% carbs, {pc.fat}% fat.
      </p>

      <h3 className="mt-6 font-display text-base font-bold text-deep">How we worked this out</h3>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-forest">
        <li>
          Resting energy (BMR): <strong className="tabular-nums text-deep">{fmt(goals.bmr_kcal)} kcal</strong>, from the Mifflin-St Jeor equation using your age, gender, height and weight.
        </li>
        <li>
          Daily energy use: BMR × <span className="tabular-nums">{goals.activity_multiplier}</span> for your activity level = <strong className="tabular-nums text-deep">{fmt(goals.tdee_kcal)} kcal</strong>.
        </li>
        <li>
          {goals.adjustment_kcal === 0 ? "No adjustment for your goal" : <>Goal adjustment of <span className="tabular-nums">{signed(goals.adjustment_kcal)} kcal</span></>}, giving a target of{" "}
          <strong className="tabular-nums text-deep">{fmt(goals.calorie_target)} kcal</strong>.
        </li>
      </ol>

      {goals.notes.length > 0 && (
        <div className="mt-4 grid gap-2">
          {goals.notes.map((n) => (
            <Alert key={n.code} kind="warning">{n.message}</Alert>
          ))}
        </div>
      )}

      <p className="mt-5 text-xs leading-relaxed text-muted">
        These are estimates, not medical advice. If you have a health condition, are pregnant or breastfeeding, or are under 18, check your targets with a doctor or registered dietitian.
      </p>
    </section>
  );
}
