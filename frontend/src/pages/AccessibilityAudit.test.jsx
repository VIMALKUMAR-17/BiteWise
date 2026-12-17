import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("../services/assistant", () => ({
  fetchAssistantConversations: vi.fn(),
  fetchAssistantConversation: vi.fn(),
  sendAssistantMessage: vi.fn(),
  deleteAssistantConversation: vi.fn(),
}));
vi.mock("../services/dashboard", () => ({
  fetchInsights: vi.fn(),
}));
vi.mock("../services/tracking", () => ({
  addWater: vi.fn(),
  deleteWater: vi.fn(),
  fetchWater: vi.fn(),
  fetchWeightHistory: vi.fn(),
  saveWeight: vi.fn(),
}));

import AnalyticsPage from "./AnalyticsPage";
import AssistantPage from "./AssistantPage";
import LandingPage from "./LandingPage";
import TrackingPage from "./TrackingPage";
import {
  deleteAssistantConversation,
  fetchAssistantConversations,
} from "../services/assistant";
import { fetchInsights } from "../services/dashboard";
import { fetchWater, fetchWeightHistory } from "../services/tracking";

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

test("AssistantPage exposes live log region, inline delete confirmation, and focuses composer on prompt click", async () => {
  fetchAssistantConversations.mockResolvedValue([
    { id: 4, title: "High-protein breakfast", message_count: 2 },
  ]);
  deleteAssistantConversation.mockResolvedValue({});

  render(<AssistantPage />);

  expect(await screen.findByText("High-protein breakfast")).toBeTruthy();
  expect(screen.queryByText(/Phase 10/i)).toBeNull();
  expect(screen.getByRole("log")).toBeTruthy();

  // Clicking a suggestion prefills and focuses the composer textarea
  fireEvent.click(screen.getByRole("button", { name: /How can I include more protein/i }));
  const composer = screen.getByLabelText("Your message");
  expect(document.activeElement).toBe(composer);

  // Deleting a conversation uses accessible inline alertdialog (not window.confirm)
  fireEvent.click(screen.getByRole("button", { name: "Delete High-protein breakfast" }));
  expect(screen.getByRole("alertdialog")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(deleteAssistantConversation).toHaveBeenCalledWith(4));
});

test("AnalyticsPage provides sr-only tables for charts and separates Refresh from date-range group", async () => {
  fetchInsights.mockResolvedValue({
    start: "2026-12-01",
    end: "2026-12-14",
    calorie_target: 1800,
    summary: {
      avg_calories: 1650,
      avg_protein_g: 95,
      days_logged: 2,
      total_days: 14,
    },
    target_adherence: {
      percentage: 100,
      days_logged: 2,
      days_at_or_below_calorie_target: 2,
    },
    nutrient_totals: {
      calories: 3300,
      protein_g: 190,
      carbs_g: 360,
      fat_g: 100,
      fiber_g: 50,
    },
    meal_breakdown: [{ meal_type: "breakfast", calories: 900, meal_count: 2 }],
    top_foods: [],
    days: [
      { date: "2026-12-13", meal_count: 1, calories: 1600, protein_g: 90, carbs_g: 180, fat_g: 50 },
      { date: "2026-12-14", meal_count: 1, calories: 1700, protein_g: 100, carbs_g: 180, fat_g: 50 },
    ],
  });

  render(<AnalyticsPage />);

  expect(await screen.findByText("Daily calories versus target")).toBeTruthy();
  expect(screen.getByText("Daily macronutrient totals")).toBeTruthy();

  const group = screen.getByRole("group", { name: "Analytics date range" });
  expect(group.querySelectorAll("button").length).toBe(3);
  expect(screen.getByRole("button", { name: "Refresh" })).toBeTruthy();
});

test("TrackingPage exposes water progressbar attributes and weight sr-only summary table", async () => {
  fetchWater.mockResolvedValue({
    total_ml: 1000,
    target_ml: 2000,
    remaining_ml: 1000,
    percentage: 50,
    entries: [],
  });
  fetchWeightHistory.mockResolvedValue({
    current_weight_kg: 68,
    target_weight_kg: 65,
    entries: [
      { id: 1, date: "2026-12-10", weight_kg: "68.5" },
      { id: 2, date: "2026-12-14", weight_kg: "68.0" },
    ],
  });

  render(<TrackingPage />);

  const bar = await screen.findByRole("progressbar", { name: "Daily water intake progress" });
  expect(bar.getAttribute("aria-valuenow")).toBe("50");
  expect(bar.getAttribute("aria-valuetext")).toContain("1,000 of 2,000 ml");
  expect(screen.getByText("Weight history for last 90 days")).toBeTruthy();
  expect(screen.queryByText(/Phase 9/i)).toBeNull();
});

test("LandingPage mobile navigation drawer manages focus, traps Tab, and returns focus on Escape", () => {
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>
  );

  const openBtn = screen.getByRole("button", { name: "Open navigation" });
  fireEvent.click(openBtn);

  const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });
  expect(dialog).toBeTruthy();

  const firstLink = within(dialog).getByRole("link", { name: "Scanner preview" });
  expect(document.activeElement).toBe(firstLink);

  const lastLink = within(dialog).getByRole("link", { name: /Create your account/i });
  lastLink.focus();
  fireEvent.keyDown(document, { key: "Tab" });
  expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Close navigation menu" }));

  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(openBtn);
});
