import { Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import { longDate } from "../utils/dates";
import { fmt1 } from "../utils/format";

const TOOLTIP_STYLE = { borderRadius: 12, border: "1px solid #D4E1D7", fontSize: 12 };

export default function WeightCard({ weight }) {
  if (!weight) return null;
  const { start_kg, current_kg, target_kg, to_go_kg, progress_percent, history } = weight;
  const reached = to_go_kg !== null && Math.abs(to_go_kg) < 0.05;

  let message = "";
  if (reached) message = "You are at your target weight.";
  else if (to_go_kg !== null) message = `${fmt1(Math.abs(to_go_kg))} kg to ${to_go_kg < 0 ? "lose" : "gain"} to reach ${fmt1(target_kg)} kg.`;

  return (
    <section className="min-w-0 rounded-2xl border border-forest/15 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="weight-heading">
      <h2 id="weight-heading" className="font-display text-xl font-semibold text-deep">Weight</h2>
      <p className="mt-2 font-display text-4xl font-bold tabular-nums text-deep">{fmt1(current_kg)} kg</p>
      <p className="mt-1 text-sm text-forest">{message}</p>

      {progress_percent !== null && (
        <div className="mt-4">
          <div className="h-2.5 overflow-hidden rounded-full bg-forest/15" role="progressbar" aria-label="Progress towards target weight" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress_percent}>
            <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${progress_percent}%` }} />
          </div>
          <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-xs tabular-nums text-forest/85">
            <span>Start {fmt1(start_kg)} kg</span>
            <span>{progress_percent}% there</span>
            <span>Target {fmt1(target_kg)} kg</span>
          </div>
        </div>
      )}

      {history.length >= 2 && (
        <div className="mt-4 h-20" role="img" aria-label={`Weight trend over ${history.length} weigh-ins`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history} margin={{ top: 6, right: 6, bottom: 6, left: 6 }}>
              <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${fmt1(v)} kg`, "Weight"]} labelFormatter={(d) => longDate(d)} />
              <Line type="monotone" dataKey="weight_kg" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 3, fill: "#16A34A" }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
