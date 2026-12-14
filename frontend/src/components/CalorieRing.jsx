import { fmt } from "../utils/format";

/** Circular calorie progress. The number in the middle is calories LEFT (or OVER),
 *  the ring fills as you eat. Orange means over target; the words say it too. */
export default function CalorieRing({ consumed, target, size = 220 }) {
  const stroke = 16;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const ratio = target > 0 ? Math.min(consumed / target, 1) : 0;
  const over = consumed > target;
  const diff = Math.abs(Math.round(target - consumed));

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${fmt(consumed)} of ${fmt(target)} calories eaten`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(250,250,245,0.16)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? "#F59E0B" : "#FAFAF5"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center text-ivory">
        <span className="font-display text-5xl font-bold tabular-nums">{fmt(diff)}</span>
        <span className="mt-1 text-sm font-medium text-ivory/85">{over ? "kcal over target" : "kcal left"}</span>
      </div>
    </div>
  );
}
