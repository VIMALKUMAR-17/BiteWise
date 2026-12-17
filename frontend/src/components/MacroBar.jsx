import { fmt } from "../utils/format";

/** One nutrient: name, "eaten / target", and a bar. `overIsFine` keeps the bar green when
 *  you pass the target (protein, fibre, water); otherwise going over turns it harvest amber. */
export default function MacroBar({ label, consumed, target, unit = "g", overIsFine = false }) {
  const pct = target > 0 ? Math.min(consumed / target, 1) * 100 : 0;
  const over = consumed > target && !overIsFine;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-deep">{label}</span>
        <span className="text-sm tabular-nums text-forest">
          {`${fmt(consumed)} / ${fmt(target)} ${unit}`}
          {over && <span className="ml-1.5 font-semibold text-amber-ink">· Over target</span>}
        </span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-sage/75"
        role="progressbar"
        aria-label={`${label} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-valuetext={`${fmt(consumed)} of ${fmt(target)} ${unit}${over ? " (over target)" : ""}`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${over ? "bg-accent" : "bg-brand"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
