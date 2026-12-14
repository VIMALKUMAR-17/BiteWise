import { relativeDay } from "../utils/dates";
import { MEAL_LABELS, fmt } from "../utils/format";

function foodSummary(foods) {
  if (foods.length <= 3) return foods.join(", ");
  return `${foods.slice(0, 3).join(", ")} and ${foods.length - 3} more`;
}

export default function RecentMeals({ meals }) {
  if (meals.length === 0) {
    return <p className="rounded-xl bg-ivory px-4 py-8 text-center text-sm text-forest/85">No meals logged yet. Meals you add will show up here.</p>;
  }
  return (
    <ul className="divide-y divide-forest/15">
      {meals.map((m) => (
        <li key={m.id} className="flex items-baseline justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
          <div className="min-w-0">
            <p className="font-semibold text-deep">
              {MEAL_LABELS[m.meal_type]}
              <span className="ml-2 text-sm font-normal tabular-nums text-forest/80">{relativeDay(m.date)}{m.eaten_at ? `, ${m.eaten_at}` : ""}</span>
            </p>
            <p className="mt-0.5 truncate text-sm text-forest">{foodSummary(m.foods) || "No foods"}</p>
          </div>
          <p className="shrink-0 text-right font-display font-semibold tabular-nums text-deep">
            {fmt(m.calories)} <span className="text-sm font-normal text-forest/80">kcal</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
