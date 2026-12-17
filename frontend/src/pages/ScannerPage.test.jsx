import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("../services/scanner", () => ({
  scanFoodImage: vi.fn(),
  confirmFoodAnalysis: vi.fn(),
}));
vi.mock("../services/foods", () => ({
  searchFoods: vi.fn(),
  searchUSDAFoods: vi.fn(),
  importUSDAFood: vi.fn(),
  calculateFoodNutrition: vi.fn(),
}));
vi.mock("../services/meals", () => ({
  logReviewAsMeal: vi.fn(),
}));

import ScannerPage from "./ScannerPage";
import { confirmFoodAnalysis, scanFoodImage } from "../services/scanner";
import { calculateFoodNutrition, searchFoods, searchUSDAFoods } from "../services/foods";
import { logReviewAsMeal } from "../services/meals";

beforeEach(() => {
  vi.clearAllMocks();
  globalThis.URL.createObjectURL = vi.fn(() => "blob:meal-preview");
  globalThis.URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
});

function uploadAndScan(container) {
  const file = new File(["img"], "idli.jpg", { type: "image/jpeg" });
  const input = container.querySelector('input[type="file"]');
  fireEvent.change(input, { target: { files: [file] } });
  fireEvent.click(screen.getByRole("button", { name: /Scan meal/i }));
}

test("unified post-scan review auto-matches best food, recalculates on portion edit, collapses alternatives, and logs only on explicit confirm", async () => {
  scanFoodImage.mockResolvedValue({
    meal_description: "Steamed idli with sambar",
    items: [{ name: "idli", confidence: 0.91, portion_g: 150, description: "Two steamed cakes" }],
    caveats: ["Bowl depth is estimated."],
    disclaimer: "General estimate only.",
  });
  searchFoods.mockResolvedValue({
    results: [
      { id: 10, name: "Idli (plain)", calories_kcal: 146 },
      { id: 11, name: "Rava Idli", calories_kcal: 175 },
    ],
  });
  searchUSDAFoods.mockResolvedValue({ results: [] });
  calculateFoodNutrition
    .mockResolvedValueOnce({
      calories_kcal: 219,
      protein_g: 7.5,
      carbohydrates_g: 42.0,
      fat_g: 1.5,
      fiber_g: 2.1,
    })
    .mockResolvedValueOnce({
      calories_kcal: 292,
      protein_g: 10.0,
      carbohydrates_g: 56.0,
      fat_g: 2.0,
      fiber_g: 2.8,
    });
  confirmFoodAnalysis.mockResolvedValue({ id: 12, status: "confirmed" });
  logReviewAsMeal.mockResolvedValue({ detail: "Meal added to your diary." });

  const { container } = render(
    <MemoryRouter>
      <ScannerPage />
    </MemoryRouter>
  );

  uploadAndScan(container);

  // Unified review surface appears without duplicate "Scan complete" card.
  expect(await screen.findByRole("heading", { name: "Review & log your meal" })).toBeTruthy();
  expect(screen.queryByText("Scan complete")).toBeNull();

  // Best match selected automatically and nutrition calculated for 150 g.
  expect(await screen.findByText("Idli (plain)")).toBeTruthy();
  expect(calculateFoodNutrition).toHaveBeenCalledWith(10, 150);
  expect((await screen.findAllByText("219 kcal")).length).toBeGreaterThan(0);

  // Alternative matches stay collapsed until expanded.
  expect(screen.queryByText("Rava Idli")).toBeNull();
  const toggle = screen.getByRole("button", { name: /Change food match/i });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(toggle);
  expect(screen.getByText("Rava Idli")).toBeTruthy();

  // Editing portion triggers automatic recalculation without a separate button click.
  const portionInput = screen.getByLabelText("Portion (g)");
  fireEvent.change(portionInput, { target: { value: "200" } });
  await waitFor(() => {
    expect(calculateFoodNutrition).toHaveBeenCalledWith(10, 200);
  });
  expect((await screen.findAllByText("292 kcal")).length).toBeGreaterThan(0);

  // Nothing is logged until the user explicitly confirms.
  expect(confirmFoodAnalysis).not.toHaveBeenCalled();
  expect(logReviewAsMeal).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: /Confirm & add to diary/i }));

  await waitFor(() => {
    expect(confirmFoodAnalysis).toHaveBeenCalledTimes(1);
    expect(logReviewAsMeal).toHaveBeenCalledTimes(1);
  });
  expect(await screen.findByRole("heading", { name: "Meal added to your food diary" })).toBeTruthy();
  expect(screen.queryByText(/Review #12/)).toBeNull();
});

test("empty scan result shows friendly recovery message and manual add option", async () => {
  scanFoodImage.mockResolvedValue({
    meal_description: "",
    items: [],
    caveats: [],
    disclaimer: "General estimate only.",
  });

  const { container } = render(
    <MemoryRouter>
      <ScannerPage />
    </MemoryRouter>
  );

  uploadAndScan(container);

  expect(await screen.findByText("No identifiable food was detected")).toBeTruthy();
  expect(screen.getByRole("button", { name: /Add food manually/i })).toBeTruthy();
});
