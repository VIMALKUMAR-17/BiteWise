import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const mockSaveProfile = vi.fn();
const mockLogout = vi.fn();
let mockAuthState;

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => mockAuthState,
}));

vi.mock("../services/dashboard", () => ({
  fetchToday: vi.fn(),
  fetchWeekly: vi.fn(),
}));

import App from "../App";
import DashboardPage from "./DashboardPage";
import OnboardingPage from "./OnboardingPage";
import { fetchToday, fetchWeekly } from "../services/dashboard";
import { toISODate } from "../utils/dates";

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  mockAuthState = {
    status: "anonymous",
    profile: { full_name: "Priya Nair", email: "priya@example.com", is_complete: false, fitness_goal: "lose_weight" },
    bootError: null,
    saveProfile: mockSaveProfile,
    logout: mockLogout,
    login: vi.fn(),
    register: vi.fn(),
    retry: vi.fn(),
  };
});

afterEach(cleanup);

test("Onboarding shows step purpose, persists draft across refresh, and avoids silent cross-step jumps", async () => {
  const { unmount } = render(
    <MemoryRouter initialEntries={["/onboarding"]}>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>
  );

  expect(screen.getByText(/Why we ask:/)).toBeTruthy();
  expect(screen.getByText(/Mifflin-St Jeor/)).toBeTruthy();

  fireEvent.change(screen.getByLabelText("Age"), { target: { value: "28" } });
  fireEvent.click(screen.getByRole("radio", { name: "Female" }));
  fireEvent.change(screen.getByLabelText("Height"), { target: { value: "162" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  expect(await screen.findByRole("heading", { name: "Your weight" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Current weight"), { target: { value: "70" } });
  fireEvent.change(screen.getByLabelText("Target weight"), { target: { value: "75" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  expect(await screen.findByRole("heading", { name: "Your plan" })).toBeTruthy();

  // Simulate page refresh (unmount & remount) -> step and entered values persist
  unmount();
  render(
    <MemoryRouter initialEntries={["/onboarding"]}>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/dashboard" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>
  );

  expect(screen.getByRole("heading", { name: "Your plan" })).toBeTruthy();

  // Pick a goal that conflicts with target_weight_kg (75 > 70 while choosing Lose weight)
  fireEvent.click(screen.getByRole("radio", { name: /^Moderately active/ }));
  fireEvent.click(screen.getByRole("radio", { name: /^Lose weight/ }));
  fireEvent.click(screen.getByRole("button", { name: "Finish setup" }));

  // Must stay on Step 3 ("Your plan") and show an explicit alert + Go to Step 2 button
  expect(screen.getByRole("heading", { name: "Your plan" })).toBeTruthy();
  expect(await screen.findByRole("alert")).toBeTruthy();
  const jumpButton = screen.getByRole("button", { name: /Go to Step 2: Your weight/i });
  expect(jumpButton).toBeTruthy();

  // Clicking the explicit jump button takes user back to Step 2 to fix target weight
  fireEvent.click(jumpButton);
  expect(await screen.findByRole("heading", { name: "Your weight" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Target weight"), { target: { value: "64" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  mockSaveProfile.mockResolvedValue({ ...mockAuthState.profile, is_complete: true });
  fireEvent.click(screen.getByRole("button", { name: "Finish setup" }));

  await waitFor(() => expect(mockSaveProfile).toHaveBeenCalledTimes(1));
  expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
});

test("Dashboard displays onboarding target introduction and next steps right after setup", async () => {
  const today = toISODate();
  fetchToday.mockResolvedValue({
    date: today,
    goals: { calorie_target: 1800, protein_g: 110, carbs_g: 205, fat_g: 55, fiber_g: 25, water_ml: 2200 },
    consumed: { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 },
    meal_count: 0,
    water: { consumed_ml: 0, target_ml: 2200, remaining_ml: 2200 },
    recent_meals: [],
    weight: { start_kg: 70, current_kg: 70, target_kg: 64, to_go_kg: -6, progress_percent: 0, history: [] },
  });
  fetchWeekly.mockResolvedValue({ start: today, end: today, calorie_target: 1800, days: [], summary: { days_logged: 0, avg_calories: null } });

  render(
    <MemoryRouter initialEntries={[{ pathname: "/dashboard", state: { justOnboarded: true } }]}>
      <DashboardPage />
    </MemoryRouter>
  );

  expect(await screen.findByRole("heading", { name: "Your daily nutrition plan is ready" })).toBeTruthy();
  expect(screen.getByText("1,800 kcal")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Scan your first meal" }).getAttribute("href")).toBe("/scanner");
  expect(screen.getByRole("link", { name: "Open Food Diary" }).getAttribute("href")).toBe("/diary");
  expect(screen.getByRole("link", { name: "View target math" }).getAttribute("href")).toBe("/profile");
});

test("App updates document.title per route and NotFoundPage points authenticated users to Dashboard", async () => {
  mockAuthState = { ...mockAuthState, status: "authenticated", profile: { ...mockAuthState.profile, is_complete: true } };

  const { unmount } = render(
    <MemoryRouter initialEntries={["/login"]}>
      <App />
    </MemoryRouter>
  );
  // PublicOnly redirects authenticated user to /dashboard, so title updates to Dashboard · BiteWise
  await waitFor(() => expect(document.title).toBe("Dashboard · BiteWise"));
  unmount();

  mockAuthState = { ...mockAuthState, status: "anonymous" };
  const { unmount: unmountLogin } = render(
    <MemoryRouter initialEntries={["/login"]}>
      <App />
    </MemoryRouter>
  );
  await waitFor(() => expect(document.title).toBe("Log In · BiteWise"));
  unmountLogin();

  mockAuthState = { ...mockAuthState, status: "authenticated", profile: { ...mockAuthState.profile, is_complete: true } };
  render(
    <MemoryRouter initialEntries={["/missing-page"]}>
      <App />
    </MemoryRouter>
  );
  await waitFor(() => expect(document.title).toBe("Page Not Found · BiteWise"));
  expect(screen.getByRole("link", { name: "Back to Dashboard" }).getAttribute("href")).toBe("/dashboard");
});
