// Rendering tests for the dashboard. The server is replaced by fixed example responses so the
// numbers on screen can be checked exactly. (The real data path is tested against Django elsewhere.)
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { toISODate } from "../utils/dates";

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({ profile: { full_name: "Asha Raman", fitness_goal: "lose_weight" } }),
}));
vi.mock("../services/dashboard", () => ({ fetchToday: vi.fn(), fetchWeekly: vi.fn() }));

import DashboardPage from "./DashboardPage";
import { fetchToday, fetchWeekly } from "../services/dashboard";

const GOALS = { calorie_target: 1730, protein_g: 106, carbs_g: 219, fat_g: 48, fiber_g: 24, water_ml: 2050 };
const ZERO = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0, sugar_g: 0, sodium_mg: 0 };
const today = toISODate();

const todayPayload = (over = {}) => ({
  date: today, goals: GOALS, consumed: ZERO, remaining: null, meal_count: 0,
  water: { consumed_ml: 0, target_ml: 2050, remaining_ml: 2050 }, recent_meals: [],
  weight: { start_kg: 68.4, current_kg: 68.4, target_kg: 62, to_go_kg: -6.4, progress_percent: 0, history: [] },
  ...over,
});
const emptyWeek = { start: today, end: today, calorie_target: 1730, days: [], summary: { days_logged: 0, total_days: 7, avg_calories: null } };

const show = async (payload, week = emptyWeek) => {
  fetchToday.mockResolvedValue(payload);
  fetchWeekly.mockResolvedValue(week);
  render(<MemoryRouter><DashboardPage /></MemoryRouter>);
  await screen.findByText(/Daily target/);
};

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

test("new user: full target left, empty states, action links go to scanner and diary", async () => {
  await show(todayPayload());
  expect(screen.getByRole("heading", { name: "Hello, Asha" })).toBeTruthy();
  const ring = screen.getByRole("img", { name: "0 of 1,730 calories eaten" });
  expect(within(ring).getByText("1,730")).toBeTruthy();   // the whole target is left
  expect(screen.getByText("kcal left")).toBeTruthy();
  expect(screen.getByText("Nothing logged today yet.")).toBeTruthy();
  expect(screen.getByText(/No meals logged yet/)).toBeTruthy();
  expect(screen.getByText(/No meals logged in the last 7 days/)).toBeTruthy();
  expect(screen.getByRole("link", { name: /Scan a meal/ }).getAttribute("href")).toBe("/scanner");
  expect(screen.getByRole("link", { name: /Log food/ }).getAttribute("href")).toBe("/diary");
});

test("partway through the day: remaining calories and nutrient bars are exact", async () => {
  await show(todayPayload({
    consumed: { ...ZERO, calories: 1240, protein_g: 62, carbs_g: 150, fat_g: 40, fiber_g: 12 },
    meal_count: 3,
    water: { consumed_ml: 750, target_ml: 2050, remaining_ml: 1300 },
  }));
  expect(screen.getByText("490")).toBeTruthy();            // 1730 - 1240
  expect(screen.getByText("3 meals logged today.")).toBeTruthy();
  expect(screen.getByText("62 / 106 g")).toBeTruthy();
  expect(screen.getByText("150 / 219 g")).toBeTruthy();
  expect(screen.getByText("750 / 2,050 ml")).toBeTruthy();
  expect(screen.getByRole("progressbar", { name: "Protein progress" }).getAttribute("aria-valuenow")).toBe("58");
});

test("over target: says so in words, not only colour, and fat bar is capped at 100%", async () => {
  await show(todayPayload({ consumed: { ...ZERO, calories: 2000, fat_g: 70 }, meal_count: 1 }));
  expect(screen.getByText("270")).toBeTruthy();
  expect(screen.getByText("kcal over target")).toBeTruthy();
  expect(screen.getByText("70 / 48 g")).toBeTruthy();
  expect(screen.getByRole("progressbar", { name: "Fat progress" }).getAttribute("aria-valuenow")).toBe("100");
});

test("recent meals and weight progress are shown from the response", async () => {
  await show(todayPayload({
    recent_meals: [{ id: 1, date: today, meal_type: "lunch", eaten_at: "13:05", calories: 620.4, protein_g: 30, foods: ["Rice", "Dal", "Paneer", "Salad", "Curd"] }],
    weight: { start_kg: 80, current_kg: 75, target_kg: 70, to_go_kg: -5, progress_percent: 50, history: [] },
  }));
  expect(screen.getByText("Lunch")).toBeTruthy();
  expect(screen.getByText("Rice, Dal, Paneer and 2 more")).toBeTruthy();
  expect(screen.getByText("620")).toBeTruthy();
  expect(screen.getByText("75 kg")).toBeTruthy();
  expect(screen.getByText("5 kg to lose to reach 70 kg.")).toBeTruthy();
  expect(screen.getByText("50% there")).toBeTruthy();
});

test("a failed load shows the error and a retry button", async () => {
  fetchToday.mockRejectedValue({ response: { status: 500, data: {} } });
  fetchWeekly.mockRejectedValue({ response: { status: 500, data: {} } });
  render(<MemoryRouter><DashboardPage /></MemoryRouter>);
  expect(await screen.findByText(/Something went wrong on our side/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
});
