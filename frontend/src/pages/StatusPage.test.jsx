// Integration smoke test: renders the real page and calls the REAL backend.
// Run with the Django server up:  VITE_API_URL=http://127.0.0.1:8000/api npm test
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test } from "vitest";
import StatusPage from "./StatusPage";

test("shows live backend and PostgreSQL status from /api/health/", async () => {
  render(
    <MemoryRouter>
      <StatusPage />
    </MemoryRouter>
  );
  expect(screen.getByText("BiteWise")).toBeTruthy();
  await waitFor(() => expect(screen.getByText(/PostgreSQL 18/)).toBeTruthy(), { timeout: 5000 });
  expect(screen.getByText("The backend answered /api/health/.")).toBeTruthy();
  // No key configured, so the app must say so instead of faking a working scanner.
  expect(screen.getByText(/rather than invent results/)).toBeTruthy();
});
