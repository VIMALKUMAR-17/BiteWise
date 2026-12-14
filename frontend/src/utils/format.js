const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });

export const fmt = (n) => whole.format(Math.round(Number(n) || 0));
export const fmt1 = (n) => oneDecimal.format(Number(n) || 0);
export const MEAL_LABELS = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snacks" };
