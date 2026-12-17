// Integration tests: real screens + real Django + real PostgreSQL.
// Start the backend first (python manage.py runserver), then: npm test
// Test accounts use @example.test emails; delete them afterwards (see README).
import { StrictMode } from "react";
import { cleanup, configure, fireEvent, render, screen } from "@testing-library/react";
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

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name) => fireEvent.click(screen.getAllByRole("button", { name })[0]); // sidebar and phone header both have Log out
const radio = (name) => fireEvent.click(screen.getByRole("radio", { name }));
const heading = (name) => screen.findByRole("heading", { name });

beforeAll(() => {
  localStorage.clear();
  tokenStore.clear();
});
afterEach(cleanup);

test("register, finish onboarding, see saved profile, log out, log back in", async () => {
  renderApp("/login");
  // Not signed in: the guard sends us to the login page.
  await heading("Log in");
  fireEvent.click(screen.getByRole("link", { name: "Create an account" }));

  await heading("Create your account");
  type("Full name", "Test Person");
  type("Email", EMAIL);
  type("Password", PASSWORD);
  type("Confirm password", PASSWORD);
  click("Create account");

  // New account has an empty profile, so we land in onboarding.
  await heading(/About you/);
  click("Continue"); // empty step must not advance
  expect(screen.getAllByText(/Enter your age|Choose one option|Enter your height/).length).toBeGreaterThan(0);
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

  // Saved in PostgreSQL; the dashboard shows the weight and the calculated daily target.
  await heading("Hello, Test");
  expect((await screen.findAllByText("68.4 kg")).length).toBeGreaterThan(0);
  expect((await screen.findAllByText(/1,730/)).length).toBeGreaterThan(0); // hand-checked target for these inputs
  expect(screen.getByText(/Your goal: lose weight/)).toBeTruthy();

  click("Log out");
  click("Confirm log out");
  await heading("Log in");
  expect(tokenStore.getRefresh()).toBeNull();

  // Log back in: profile is complete, so we go straight home (no onboarding).
  type("Email", EMAIL);
  type("Password", PASSWORD);
  click("Log in");
  await heading("Hello, Test");
});

test("a page reload restores the session from the refresh token", async () => {
  expect(tokenStore.getRefresh()).toBeTruthy();
  tokenStore.setAccess(null); // a reload wipes the in-memory access token
  renderApp("/profile"); // StrictMode runs the restore twice; both must share one refresh call
  await heading("Your profile");
  expect(screen.getByLabelText("Age").value).toBe("29");
  expect(screen.getByLabelText("Email").value).toBe(EMAIL);
  // The targets panel loads from /api/goals/ and shows the working.
  expect(await screen.findByText("Your daily targets")).toBeTruthy();
  expect(await screen.findByText(/Mifflin-St Jeor/)).toBeTruthy();
});

test("an expired access token is refreshed automatically", async () => {
  tokenStore.setAccess("expired.or.invalid.token");
  const profile = await getProfile(); // first attempt 401s, the client refreshes and replays
  expect(profile.email).toBe(EMAIL);
});

test("wrong password shows one generic error", async () => {
  localStorage.clear();
  tokenStore.clear();
  renderApp("/login");
  await heading("Log in");
  type("Email", EMAIL);
  type("Password", "Not-The-Password-1");
  click("Log in");
  expect(await screen.findByText("Incorrect email or password.")).toBeTruthy();
});

test("registering an existing email shows the server message under the field", async () => {
  localStorage.clear();
  tokenStore.clear();
  renderApp("/register");
  await heading("Create your account");
  type("Full name", "Someone Else");
  type("Email", EMAIL);
  type("Password", PASSWORD);
  type("Confirm password", PASSWORD);
  click("Create account");
  expect(await screen.findByText("An account with this email already exists.")).toBeTruthy();
});

test("register form catches mismatched passwords before calling the server", async () => {
  renderApp("/register");
  await heading("Create your account");
  type("Full name", "Mismatch Person");
  type("Email", "mismatch@example.test");
  type("Password", PASSWORD);
  type("Confirm password", "Something-Else-9");
  click("Create account");
  expect(await screen.findByText("Passwords do not match.")).toBeTruthy();
});
