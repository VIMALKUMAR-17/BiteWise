export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other or prefer not to say" },
];

export const ACTIVITY_LEVELS = [
  { value: "sedentary", label: "Sedentary", description: "Desk job, little or no exercise" },
  { value: "light", label: "Lightly active", description: "Exercise 1 to 3 days a week" },
  { value: "moderate", label: "Moderately active", description: "Exercise 3 to 5 days a week" },
  { value: "active", label: "Very active", description: "Hard exercise 6 to 7 days a week" },
  { value: "very_active", label: "Extremely active", description: "Physical job or twice-daily training" },
];

export const GOALS = [
  { value: "lose_weight", label: "Lose weight", description: "Eat a little less than you burn" },
  { value: "maintain_weight", label: "Maintain weight", description: "Keep your weight steady" },
  { value: "gain_weight", label: "Gain weight", description: "Eat a little more than you burn" },
  { value: "build_muscle", label: "Build muscle", description: "More protein alongside strength training" },
  { value: "improve_health", label: "Improve overall health", description: "Balanced eating without a weight focus" },
];

export const labelFor = (options, value) => options.find((o) => o.value === value)?.label ?? "";
