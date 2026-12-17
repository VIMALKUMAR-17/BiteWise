import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("../services/tracking", () => ({
  addWater: vi.fn(),
  deleteWater: vi.fn(),
  fetchWater: vi.fn(),
  fetchWeightHistory: vi.fn(),
  saveWeight: vi.fn(),
}));

import TrackingPage from "./TrackingPage";
import { fetchWater, fetchWeightHistory } from "../services/tracking";

beforeEach(() => {
  vi.clearAllMocks();
  fetchWeightHistory.mockResolvedValue({
    current_weight_kg: 68.5,
    target_weight_kg: 65,
    entries: [],
  });
});

afterEach(cleanup);

test("WaterPanel renders error alert and retry button instead of crashing when fetchWater fails", async () => {
  fetchWater.mockRejectedValueOnce({ response: { status: 500, data: {} } });

  render(<TrackingPage />);

  expect(await screen.findByRole("alert")).toBeTruthy();
  const retry = screen.getByRole("button", { name: "Try again" });
  expect(retry).toBeTruthy();

  fetchWater.mockResolvedValueOnce({
    total_ml: 500,
    target_ml: 2000,
    remaining_ml: 1500,
    percentage: 25,
    entries: [{ id: 1, amount_ml: 500, created_at: "2026-12-14T10:00:00Z" }],
  });

  fireEvent.click(retry);

  expect(await screen.findByText("25% of target · 1,500 ml remaining")).toBeTruthy();
});
