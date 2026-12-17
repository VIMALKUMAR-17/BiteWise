import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const mockLogout = vi.fn();

vi.mock("../hooks/useAuth", () => ({
  useAuth: () => ({
    status: "authenticated",
    profile: { full_name: "Asha Raman", email: "asha@example.com", is_complete: true },
    logout: mockLogout,
  }),
}));

import AppLayout from "./AppLayout";

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

function renderShell(initialPath = "/dashboard") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<h1>Dashboard body</h1>} />
          <Route path="/profile" element={<h1>Profile body</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

test("renders skip link, clickable BiteWise logos, and accessible logout confirmation", async () => {
  renderShell("/dashboard");

  const skip = screen.getByRole("link", { name: "Skip to main content" });
  expect(skip.getAttribute("href")).toBe("#main-content");
  expect(document.getElementById("main-content")).toBeTruthy();

  const logoLinks = screen.getAllByRole("link", { name: "BiteWise dashboard" });
  expect(logoLinks.length).toBeGreaterThanOrEqual(2);
  logoLinks.forEach((link) => expect(link.getAttribute("href")).toBe("/dashboard"));

  // Clicking Log out opens accessible confirmation without signing out immediately
  const logoutButtons = screen.getAllByRole("button", { name: "Log out" });
  fireEvent.click(logoutButtons[1]); // mobile header icon button
  expect(mockLogout).not.toHaveBeenCalled();

  const dialog = screen.getByRole("alertdialog", { name: "Log out of BiteWise?" });
  expect(dialog).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(mockLogout).not.toHaveBeenCalled();

  fireEvent.click(logoutButtons[0]);
  fireEvent.click(screen.getByRole("button", { name: "Confirm log out" }));
  await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));
});

test("mobile More drawer manages focus, traps Tab, and restores focus on Escape", () => {
  renderShell("/dashboard");

  const moreBtn = screen.getByRole("button", { name: "More" });
  fireEvent.click(moreBtn);

  const drawer = screen.getByRole("dialog", { name: "More navigation destinations" });
  expect(drawer).toBeTruthy();

  const closeBtn = screen.getByRole("button", { name: "Close more menu" });
  const drawerLogout = within(drawer).getByRole("button", { name: "Log out" });

  // Focus starts on first nav link in drawer
  expect(document.activeElement?.textContent).toContain("Analytics");

  // Shift+Tab from first focusable item (close button) wraps to last item (drawer Log out)
  closeBtn.focus();
  fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(drawerLogout);

  // Escape closes drawer and returns focus to More trigger
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(moreBtn);
});
