import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test } from "vitest";
import LandingPage from "./LandingPage";

afterEach(cleanup);

test("LandingPage renders Botanical Premium hero, photography, CTAs, and interactive preview", () => {
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>
  );

  expect(
    screen.getByRole("heading", {
      name: /Every meal understood, nothing logged blind\./i,
    })
  ).toBeTruthy();

  // Prominent hero actions
  const startLinks = screen.getAllByRole("link", { name: /Start tracking/i });
  expect(startLinks[0].getAttribute("href")).toBe("/register");
  expect(
    screen.getByRole("link", { name: /Explore scanner/i }).getAttribute("href")
  ).toBe("#product-preview");

  // Illustrative labeling on sample bowl card
  expect(screen.getByText(/Illustrative bowl preview/i)).toBeTruthy();

  // Interactive portion scaling updates preview totals
  expect(screen.getByText(/458 kcal · 19\.9g protein/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "1.5x Hearty" }));
  expect(screen.getByText(/687 kcal · 29\.8g protein/)).toBeTruthy();

  // Interactive step toggle updates preview mode & badge
  fireEvent.click(screen.getByRole("button", { name: /Confirmed daily log/i }));
  expect(
    screen.getByRole("heading", { name: "Confirmed Daily Command Summary" })
  ).toBeTruthy();
  expect(screen.getByText("Confirmed & logged")).toBeTruthy();
});
