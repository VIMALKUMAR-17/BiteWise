import { relativeDay } from "../utils/dates";
import { MEAL_LABELS, fmt } from "../utils/format";

const MEAL_IMAGES = {
  breakfast: "/images/meal-breakfast.jpg",
  lunch: "/images/meal-lunch.jpg",
  dinner: "/images/meal-dinner.jpg",
  snack: "/images/meal-snack.jpg",
};

function foodSummary(foods) {
  if (foods.length <= 3) return foods.join(", ");
  return `${foods.slice(0, 3).join(", ")} and ${foods.length - 3} more`;
}

export default function RecentMeals({ meals }) {
  if (meals.length === 0) {
    return (
      <p className="rounded-2xl border border-sage bg-ivory px-4 py-8 text-center text-sm text-muted">
        No meals logged yet. Meals you add will show up here.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-sage/80">
      {meals.map((m) => (
        <li key={m.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
          <div className="flex min-w-0 items-center gap-3.5">
            <img
              src={MEAL_IMAGES[m.meal_type] ?? MEAL_IMAGES.lunch}
              alt=""
              className="h-13 w-13 shrink-0 rounded-2xl border border-sage object-cover bg-sage/20"
            />
            <div className="min-w-0">
              <p className="font-semibold text-deep">
                {MEAL_LABELS[m.meal_type]}
                <span className="ml-2 text-xs font-medium tabular-nums text-muted">
                  {relativeDay(m.date)}
                  {m.eaten_at ? `, ${m.eaten_at}` : ""}
                </span>
              </p>
              <p className="mt-0.5 truncate text-sm text-forest">{foodSummary(m.foods) || "No foods"}</p>
            </div>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <p className="font-display text-base font-bold text-deep">
              {fmt(m.calories)} <span className="text-xs font-medium text-muted">kcal</span>
            </p>
            {m.protein_g != null && (
              <p className="text-xs text-muted">{fmt(m.protein_g)} g protein</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
