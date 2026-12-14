// Mirrors the server limits so people get instant feedback. The server remains the authority.
const toNumber = (v) => (v === "" || v == null ? NaN : Number(v));
const oneDecimal = (v) => /^\d+(\.\d)?$/.test(String(v).trim());

const choice = (field) => (v) => (v[field] ? null : "Choose one option.");
const decimalInRange = (label, min, max, unit) => (v, field) => {
  const raw = v[field];
  const n = toNumber(raw);
  if (Number.isNaN(n) || !oneDecimal(raw)) return `Enter your ${label} in ${unit}, with at most one decimal place.`;
  if (n < min || n > max) return `Enter a ${label} between ${min} and ${max} ${unit}.`;
  return null;
};

const RULES = {
  age: (v) => {
    const n = toNumber(v.age);
    return Number.isInteger(n) && n >= 13 && n <= 120 ? null : "Enter your age as a whole number between 13 and 120.";
  },
  gender: choice("gender"),
  height_cm: (v) => decimalInRange("height", 100, 250, "cm")(v, "height_cm"),
  current_weight_kg: (v) => decimalInRange("weight", 25, 400, "kg")(v, "current_weight_kg"),
  target_weight_kg: (v) => {
    const base = decimalInRange("target weight", 25, 400, "kg")(v, "target_weight_kg");
    if (base) return base;
    const now = toNumber(v.current_weight_kg);
    const target = toNumber(v.target_weight_kg);
    if (v.fitness_goal === "lose_weight" && target > now) return "For a weight-loss goal, the target must not be above your current weight.";
    if (v.fitness_goal === "gain_weight" && target < now) return "For a weight-gain goal, the target must not be below your current weight.";
    return null;
  },
  activity_level: choice("activity_level"),
  fitness_goal: choice("fitness_goal"),
};

export const PROFILE_FIELDS = Object.keys(RULES);

/** Returns { field: message } for the given fields (all fields by default). */
export function validateProfile(values, fields = PROFILE_FIELDS) {
  const errors = {};
  for (const f of fields) {
    const message = RULES[f](values);
    if (message) errors[f] = message;
  }
  return errors;
}

export const emptyProfileValues = () => ({
  age: "", gender: "", height_cm: "", current_weight_kg: "", target_weight_kg: "", activity_level: "", fitness_goal: "",
});

export const valuesFromProfile = (p) => ({
  age: p?.age == null ? "" : String(p.age),
  gender: p?.gender ?? "",
  height_cm: p?.height_cm == null ? "" : String(p.height_cm),
  current_weight_kg: p?.current_weight_kg == null ? "" : String(p.current_weight_kg),
  target_weight_kg: p?.target_weight_kg == null ? "" : String(p.target_weight_kg),
  activity_level: p?.activity_level ?? "",
  fitness_goal: p?.fitness_goal ?? "",
});

export const payloadFromValues = (v) => ({
  age: Number(v.age),
  gender: v.gender,
  height_cm: Number(v.height_cm),
  current_weight_kg: Number(v.current_weight_kg),
  target_weight_kg: Number(v.target_weight_kg),
  activity_level: v.activity_level,
  fitness_goal: v.fitness_goal,
});
