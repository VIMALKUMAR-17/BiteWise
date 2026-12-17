import { Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import { longDate } from "../utils/dates";
import { fmt1 } from "../utils/format";

const TOOLTIP_STYLE = {
  borderRadius: 14,
  border: "1px solid #DDE6D9",
  backgroundColor: "#FFFFFF",
  color: "#123D2B",
  fontSize: 12,
};

export default function WeightCard({ weight }) {
  if (!weight) return null;
  const { start_kg, current_kg, target_kg, to_go_kg, progress_percent, history } = weight;
  const reached = to_go_kg !== null && Math.abs(to_go_kg) < 0.05;

  let message = "";
  if (reached) message = "You are at your target weight.";
  else if (to_go_kg !== null) message = `${fmt1(Math.abs(to_go_kg))} kg to ${to_go_kg < 0 ? "lose" : "gain"} to reach ${fmt1(target_kg)} kg.`;

  return (
    <section
      className="min-w-0 rounded-3xl border border-sage bg-white p-5 shadow-xs sm:p-6"
      aria-labelledby="weight-heading"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Body trend</p>
          <h2 id="weight-heading" className="mt-1 font-display text-xl font-bold text-deep">
            Weight
          </h2>
        </div>
        {progress_percent !== null && (
          <span className="rounded-full bg-sage/55 px-3 py-1 text-xs font-semibold text-deep tabular-nums">
            {progress_percent}% there
          </span>
        )}
      </div>

      <p className="mt-3 font-display text-4xl font-extrabold tracking-tight tabular-nums text-deep">
        {fmt1(current_kg)} kg
      </p>
      <p className="mt-1 text-sm text-forest">{message}</p>

      {progress_percent !== null && (
        <div className="mt-4">
          <div
            className="h-2.5 overflow-hidden rounded-full bg-sage/75"
            role="progressbar"
            aria-label="Progress towards target weight"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress_percent}
            aria-valuetext={`${progress_percent}% towards target weight (${fmt1(current_kg)} kg of ${fmt1(target_kg)} kg)`}
          >
            <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${progress_percent}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs tabular-nums text-muted">
            <span>Start {fmt1(start_kg)} kg</span>
            <span>Target {fmt1(target_kg)} kg</span>
          </div>
        </div>
      )}

      {history.length >= 2 && (
        <>
          <div
            className="mt-4 h-24 rounded-2xl border border-sage/60 bg-ivory/65 px-2 pt-2"
            role="img"
            aria-label={`Weight trend over ${history.length} weigh-ins. The same values are in the table below.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 6, right: 6, bottom: 6, left: 6 }}>
                <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v) => [`${fmt1(v)} kg`, "Weight"]}
                  labelFormatter={(d) => longDate(d)}
                />
                <Line
                  type="monotone"
                  dataKey="weight_kg"
                  stroke="#28734B"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#123D2B", strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <table className="sr-only">
            <caption>Weight history</caption>
            <thead>
              <tr><th>Date</th><th>Weight (kg)</th></tr>
            </thead>
            <tbody>
              {history.map((entry) => (
                <tr key={entry.date}><td>{longDate(entry.date)}</td><td>{fmt1(entry.weight_kg)}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
