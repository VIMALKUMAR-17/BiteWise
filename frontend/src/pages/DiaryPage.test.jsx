import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("../hooks/useGoals", () => ({
  useGoals: vi.fn(),
}));
vi.mock("../services/meals", () => ({
  fetchMeals: vi.fn(),
  createMeal: vi.fn(),
  deleteMeal: vi.fn(),
}));
vi.mock("../services/foods", () => ({
  searchFoods: vi.fn(),
  searchUSDAFoods: vi.fn(),
  importUSDAFood: vi.fn(),
}));

import DiaryPage from "./DiaryPage";
import { useGoals } from "../hooks/useGoals";
import { createMeal, deleteMeal, fetchMeals } from "../services/meals";
import { importUSDAFood, searchFoods, searchUSDAFoods } from "../services/foods";
import { toISODate } from "../utils/dates";

const TODAY = toISODate();

beforeEach(() => {
  vi.clearAllMocks();
  useGoals.mockReturnValue({
    status: "ready",
    goals: {
      calorie_target: 2000,
      protein_g: 100,
      carbs_g: 250,
      fat_g: 60,
      fiber_g: 30,
    },
    error: null,
  });
});

afterEach(cleanup);

test("displays daily targets, consumed, remaining, grouped meals, and enforces non-future date navigation", async () => {
  fetchMeals.mockResolvedValue([
    {
      id: 1,
      meal_type: "breakfast",
      date: TODAY,
      entries: [
        {
          id: 11,
          food_name: "Idli",
          quantity_g: "150.0",
          calories: "219.0",
          protein_g: "7.5",
          carbs_g: "42.0",
          fat_g: "1.5",
          fiber_g: "2.1",
        },
      ],
      totals: {
        calories: 219,
        protein_g: 7.5,
        carbs_g: 42,
        fat_g: 1.5,
        fiber_g: 2.1,
      },
    },
  ]);

  render(<DiaryPage />);

  expect(await screen.findByText(/of 2,000 kcal · 1,781 kcal left/)).toBeTruthy();
  expect(screen.getByText(/of 100 g · 92.5 g left/)).toBeTruthy();

  // Grouped headings are present and Breakfast shows its meal
  expect(screen.getByRole("heading", { name: "Breakfast" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Lunch" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Dinner" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Snacks" })).toBeTruthy();
  expect(screen.getByText("Idli")).toBeTruthy();

  // Next day is disabled on today; Previous day navigates back and enables Next day
  const nextBtn = screen.getByRole("button", { name: "Next day" });
  expect(nextBtn.disabled).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: "Previous day" }));
  await waitFor(() => expect(fetchMeals).toHaveBeenCalledTimes(2));
  expect(screen.getByRole("button", { name: "Next day" }).disabled).toBe(false);

  // Attempting to select a future date clamps back to today
  const dateInput = screen.getByLabelText("Diary date");
  fireEvent.change(dateInput, { target: { value: "2099-01-01" } });
  expect(dateInput.value).toBe(TODAY);
});

test("food search, USDA import, live draft nutrition totals, and meal save work end to end", async () => {
  fetchMeals.mockResolvedValue([]);
  searchFoods.mockResolvedValue({
    results: [
      {
        id: 10,
        name: "Idli",
        calories_kcal: 146,
        protein_g: 5,
        carbohydrates_g: 28,
        fat_g: 1,
        fiber_g: 1.4,
      },
    ],
  });
  searchUSDAFoods.mockResolvedValue({
    results: [
      {
        source_id: "usda-99",
        name: "Almonds",
        description: "Nuts",
        calories_kcal: 579,
      },
    ],
  });
  importUSDAFood.mockResolvedValue({
    created: true,
    food: {
      id: 22,
      name: "Almonds",
      calories_kcal: 579,
      protein_g: 21,
      carbohydrates_g: 22,
      fat_g: 50,
      fiber_g: 12.5,
    },
  });
  createMeal.mockResolvedValue({ id: 5 });

  render(<DiaryPage />);
  await screen.findAllByText(/Nothing logged yet/);

  fireEvent.click(screen.getByRole("button", { name: "Lunch" }));
  fireEvent.change(screen.getByLabelText("Search foods"), {
    target: { value: "idli" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Search$/i }));

  expect(await screen.findByText("Idli")).toBeTruthy();
  expect(screen.getByText("Almonds")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(screen.getByText("Live draft total")).toBeTruthy();
  expect(screen.getAllByText(/146 kcal/).length).toBeGreaterThan(0);

  // Adjusting serving quantity updates live draft totals immediately
  fireEvent.change(screen.getByLabelText("Idli quantity in grams"), {
    target: { value: "200" },
  });
  expect(screen.getAllByText(/292 kcal/).length).toBeGreaterThan(0);

  // USDA import adds food and updates live draft total
  fireEvent.click(screen.getByRole("button", { name: /Import & Add/i }));
  await waitFor(() => expect(importUSDAFood).toHaveBeenCalledWith("usda-99"));
  expect(await screen.findAllByText(/871 kcal/)).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: /Save Lunch/i }));
  await waitFor(() =>
    expect(createMeal).toHaveBeenCalledWith({
      meal_type: "lunch",
      date: TODAY,
      items: [
        { food_id: 10, quantity_g: 200 },
        { food_id: 22, quantity_g: 100 },
      ],
    })
  );
});

test("edits logged meal quantities and deletes meals via accessible inline confirmation", async () => {
  fetchMeals.mockResolvedValue([
    {
      id: 7,
      meal_type: "dinner",
      date: TODAY,
      entries: [
        {
          id: 71,
          food_name: "Oats",
          quantity_g: "50.0",
          calories: "194.5",
          protein_g: "8.5",
          carbs_g: "33.0",
          fat_g: "3.5",
          fiber_g: "5.0",
        },
      ],
      totals: {
        calories: 194.5,
        protein_g: 8.5,
        carbs_g: 33,
        fat_g: 3.5,
        fiber_g: 5,
      },
    },
  ]);
  searchFoods.mockResolvedValue({
    results: [{ id: 30, name: "Oats", calories_kcal: 389 }],
  });
  createMeal.mockResolvedValue({ id: 8 });
  deleteMeal.mockResolvedValue({});

  render(<DiaryPage />);
  await screen.findByText("Oats");

  // Edit quantity flow
  fireEvent.click(screen.getByRole("button", { name: "Edit Dinner quantities" }));
  const editInput = await screen.findByLabelText("Edit Oats quantity in grams");
  await waitFor(() => expect(editInput.disabled).toBe(false));
  fireEvent.change(editInput, { target: { value: "80" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await waitFor(() => {
    expect(createMeal).toHaveBeenCalledWith({
      meal_type: "dinner",
      date: TODAY,
      items: [{ food_id: 30, quantity_g: 80 }],
    });
    expect(deleteMeal).toHaveBeenCalledWith(7);
  });

  // Inline delete confirmation (no window.confirm)
  fireEvent.click(screen.getByRole("button", { name: "Delete Dinner meal" }));
  expect(screen.getByRole("alertdialog")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  await waitFor(() => expect(deleteMeal).toHaveBeenCalledWith(7));
});
