import { fmt } from "../utils/format";

/** One nutrient: name, "eaten / target", and a bar. `overIsFine` keeps the bar green when
 *  you pass the target (protein, fibre, water); otherwise going over turns it orange. */
export default function MacroBar({ label, consumed, target, unit = "g", overIsFine = false }) {
  const pct = target > 0 ? Math.min(consumed / target, 1) * 100 : 0;
  const over = consumed > target && !overIsFine;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-deep">{label}</span>
        <span className="text-sm tabular-nums text-forest">{`${fmt(consumed)} / ${fmt(target)} ${unit}`}</span>
      </div>
      <div
        className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-forest/15"
        role="progressbar"
        aria-label={`${label} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <div className={`h-full rounded-full transition-[width] duration-500 ${over ? "bg-accent" : "bg-brand"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
