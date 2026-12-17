import { fmt } from "../utils/format";

/** Circular calorie progress. The number in the middle is calories LEFT (or OVER),
 *  the ring fills as you eat. Harvest amber means over target; the words say it too. */
export default function CalorieRing({ consumed, target, size = 220 }) {
  const stroke = 15;
  const r = (size - stroke - 8) / 2;
  const innerR = r - 14;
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
        <circle
          cx={size / 2}
          cy={size / 2}
          r={innerR}
          fill="none"
          stroke="rgba(221, 230, 217, 0.22)"
          strokeWidth="1.5"
          strokeDasharray="3 7"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(245, 241, 231, 0.16)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={over ? "#D99A35" : "#F5F1E7"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center text-ivory">
        <span className="font-display text-5xl font-extrabold tracking-tight tabular-nums text-white">
          {fmt(diff)}
        </span>
        <span className="mt-1 text-sm font-medium text-sage">
          {over ? "kcal over target" : "kcal left"}
        </span>
      </div>
    </div>
  );
}
