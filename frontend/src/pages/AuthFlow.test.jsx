
// Integration tests: real screens + real Django + real PostgreSQL.
// Start the backend first (python manage.py runserver), then: npm test
// Test accounts use @example.test emails; delete them afterwards (see README).

import { StrictMode } from "react";
import {
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, expect, test } from "vitest";

import App from "../App";
import { AuthProvider } from "../context/AuthContext";
import { getProfile } from "../services/profile";
import { tokenStore } from "../services/tokenStore";

configure({ asyncUtilTimeout: 10000 });

const EMAIL = `ui-${Date.now()}@example.test`;
const PASSWORD = "Gr33n-Plate-Tracker!";

const renderApp = (path) =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </StrictMode>
  );

const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), {
    target: { value },
  });

const click = (name) =>
  fireEvent.click(screen.getAllByRole("button", { name })[0]);

const radio = (name) =>
  fireEvent.click(screen.getByRole("radio", { name }));

const heading = (name) =>
  screen.findByRole("heading", { name });

beforeAll(() => {
  localStorage.clear();
  tokenStore.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  tokenStore.clear();
});

test("register, finish onboarding, see saved profile, log out, log back in", async () => {
  renderApp("/login");

  await heading("Log in");

  fireEvent.click(
    screen.getByRole("link", { name: "Create an account" })
  );

  await heading("Create your account");

  type("Full name", "Test Person");
  type("Email", EMAIL);
  type("Password", PASSWORD);
  type("Confirm password", PASSWORD);

  click("Create account");

  await heading(/About you/);

  // Empty onboarding step must not advance.
  click("Continue");

  expect(
    screen.getAllByText(
      /Enter your age|Choose one option|Enter your height/
    ).length
  ).toBeGreaterThan(0);

  type("Age", "29");
  radio("Female");
  type("Height", "162.5");

  click("Continue");

  await heading("Your weight");

  type("Current weight", "68.4");
  type("Target weight", "62");

  click("Continue");

  await heading("Your plan");

  radio(/^Moderately active/);
  radio(/^Lose weight/);

  click("Finish setup");

  await heading("Hello, Test");

  expect(
    (await screen.findAllByText("68.4 kg")).length
  ).toBeGreaterThan(0);

  expect(
    (await screen.findAllByText(/1,730/)).length
  ).toBeGreaterThan(0);

  expect(
    screen.getByText(/Your goal: lose weight/)
  ).toBeTruthy();

  click("Log out");
  click("Confirm log out");

  await heading("Log in");

  expect(tokenStore.getRefresh()).toBeNull();

  type("Email", EMAIL);
  type("Password", PASSWORD);

  click("Log in");

  await heading("Hello, Test");
});

test("a page reload restores the session from the refresh token", async () => {
  const reloadEmail = `reload-${Date.now()}@example.test`;

  renderApp("/register");

  await heading("Create your account");

  type("Full name", "Reload Person");
  type("Email", reloadEmail);
  type("Password", PASSWORD);
  type("Confirm password", PASSWORD);

  click("Create account");

  // Complete the real onboarding flow.
  await heading(/About you/);

  type("Age", "29");
  radio("Female");
  type("Height", "162.5");

  click("Continue");

  await heading("Your weight");

  type("Current weight", "68.4");
  type("Target weight", "62");

  click("Continue");

  await heading("Your plan");

  radio(/^Moderately active/);
  radio(/^Lose weight/);

  click("Finish setup");

  await heading("Hello, Reload");

  // The access token exists only in memory.
  // Keep the refresh token in localStorage.
  expect(tokenStore.getRefresh()).toBeTruthy();

  tokenStore.setAccess(null);

  cleanup();

  // Simulate a fresh page load.
  renderApp("/profile");

  // AuthProvider should restore the session using the refresh token.
  await heading("Your profile");

  expect(screen.getByLabelText("Email").value).toBe(reloadEmail);
  expect(screen.getByLabelText("Age").value).toBe("29");

  expect(
    await screen.findByText("Your daily targets")
  ).toBeTruthy();
});

test("an expired access token is refreshed automatically", async () => {
  const { loginRequest } = await import("../services/auth");

  const tokens = await loginRequest(EMAIL, PASSWORD);

  tokenStore.setRefresh(tokens.refresh);
  tokenStore.setAccess("expired.or.invalid.token");

  const profile = await getProfile();

  expect(profile.email).toBe(EMAIL);

  expect(
    tokenStore.getAccess()
  ).not.toBe("expired.or.invalid.token");
});

test("wrong password shows one generic error", async () => {
  renderApp("/login");

  await heading("Log in");

  type("Email", EMAIL);
  type("Password", "Not-The-Password-1");

  click("Log in");

  expect(
    await screen.findByText("Incorrect email or password.")
  ).toBeTruthy();
});

test("registering an existing email shows the server message under the field", async () => {
  const existingEmail = `duplicate-${Date.now()}@example.test`;

  const { registerRequest } = await import("../services/auth");

  await registerRequest({
    full_name: "Existing Person",
    email: existingEmail,
    password: PASSWORD,
    confirm_password: PASSWORD,
  });

  renderApp("/register");

  await heading("Create your account");

  type("Full name", "Someone Else");
  type("Email", existingEmail);
  type("Password", PASSWORD);
  type("Confirm password", PASSWORD);

  click("Create account");

  expect(
    await screen.findByText(
      "An account with this email already exists."
    )
  ).toBeTruthy();
});

test("register form catches mismatched passwords before calling the server", async () => {
  renderApp("/register");

  await heading("Create your account");

  type("Full name", "Mismatch Person");
  type("Email", `mismatch-${Date.now()}@example.test`);
  type("Password", PASSWORD);
  type("Confirm password", "Something-Else-9");

  click("Create account");

  expect(
    await screen.findByText("Passwords do not match.")
  ).toBeTruthy();
});
