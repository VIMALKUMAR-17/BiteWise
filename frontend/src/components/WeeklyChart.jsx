import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { longDate, weekdayShort } from "../utils/dates";
import { fmt } from "../utils/format";

const TICK = { fill: "#1A4733", fontSize: 12 };
const TOOLTIP_STYLE = {
  borderRadius: 14,
  border: "1px solid #DDE6D9",
  backgroundColor: "#FFFFFF",
  color: "#123D2B",
  fontSize: 12,
};

/** Calories for the last 7 days with a dashed line at the daily target. */
export default function WeeklyChart({ weekly }) {
  const target = weekly.calorie_target;
  const { summary } = weekly;
  const data = weekly.days.map((d) => ({
    date: d.date,
    day: weekdayShort(d.date),
    calories: Math.round(d.calories),
    logged: d.meal_count > 0,
  }));

  if (summary.days_logged === 0) {
    return (
      <p className="rounded-2xl border border-sage bg-ivory px-4 py-10 text-center text-sm text-muted">
        No meals logged in the last 7 days yet. Your week will appear here.
      </p>
    );
  }

  return (
    <div>
      <p className="text-sm text-forest">
        Average on the {summary.days_logged} {summary.days_logged === 1 ? "day" : "days"} you logged food:{" "}
        <strong className="font-display tabular-nums text-deep">{fmt(summary.avg_calories)} kcal</strong>
      </p>
      <div
        className="mt-4 h-60"
        role="img"
        aria-label="Bar chart of calories eaten each day for the last 7 days. The same numbers are in the table below."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 18, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#DDE6D9" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={TICK} />
            <YAxis tickLine={false} axisLine={false} width={44} tick={TICK} tickFormatter={fmt} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              cursor={{ fill: "rgba(40, 115, 75, 0.08)" }}
              formatter={(v) => [`${fmt(v)} kcal`, "Eaten"]}
              labelFormatter={(_, payload) => (payload?.[0] ? longDate(payload[0].payload.date) : "")}
            />
            {target ? (
              <ReferenceLine
                y={target}
                ifOverflow="extendDomain"
                stroke="#D99A35"
                strokeWidth={1.5}
                strokeDasharray="6 4"
                label={{
                  value: `Target ${fmt(target)}`,
                  position: "insideTopRight",
                  fill: "#916117",
                  fontSize: 12,
                }}
              />
            ) : null}
            <Bar dataKey="calories" radius={[8, 8, 0, 0]} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.date} fill={target && d.calories > target ? "#D99A35" : "#28734B"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Calories eaten per day</caption>
        <thead>
          <tr><th>Day</th><th>Calories</th><th>Target status</th></tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{longDate(d.date)}</td>
              <td>{d.logged ? d.calories : "nothing logged"}</td>
              <td>{!d.logged ? "No meals logged" : target && d.calories > target ? "Over target" : "Within target"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
