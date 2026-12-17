/** Compact nutrition or progress tile with tabular-nums formatting. */
export default function MetricTile({ label, value, detail, progress, over = false, className = "" }) {
  return (
    <div className={`min-w-0 rounded-2xl border border-sage/80 bg-ivory/75 p-4 ${className}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-deep">{value}</p>
      {typeof progress === "number" && (
        <div
          className="mt-2.5 h-2 overflow-hidden rounded-full bg-sage"
          role="progressbar"
          aria-label={`${label} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(Math.min(Math.max(progress, 0), 100))}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${over ? "bg-accent" : "bg-brand"}`}
            style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
          />
        </div>
      )}
      {detail && <p className="mt-1.5 text-xs tabular-nums text-muted">{detail}</p>}
    </div>
  );
}
