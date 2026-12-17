import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Bot,
  Camera,
  ChartColumn,
  Droplets,
  Ellipsis,
  LayoutDashboard,
  LogOut,
  UserRound,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import Button from "../components/Button";
import { Logo } from "../components/Logo";
import { useAuth } from "../hooks/useAuth";

const NAV = [
  { to: "/dashboard", label: "Dashboard", shortLabel: "Home", Icon: LayoutDashboard, end: true },
  { to: "/scanner", label: "AI Scanner", shortLabel: "Scanner", Icon: Camera },
  { to: "/diary", label: "Food Diary", shortLabel: "Diary", Icon: BookOpen },
  { to: "/analytics", label: "Analytics", shortLabel: "Analytics", Icon: ChartColumn },
  { to: "/tracking", label: "Weight & water", shortLabel: "Tracking", Icon: Droplets },
  { to: "/assistant", label: "AI Assistant", shortLabel: "Chat", Icon: Bot },
  { to: "/profile", label: "Profile", shortLabel: "Profile", Icon: UserRound },
];

const MOBILE_PRIMARY_PATHS = new Set(["/dashboard", "/scanner", "/diary", "/assistant"]);
const MOBILE_PRIMARY = NAV.filter((item) => MOBILE_PRIMARY_PATHS.has(item.to));
const MOBILE_MORE = NAV.filter((item) => !MOBILE_PRIMARY_PATHS.has(item.to));

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const sideLink = ({ isActive }) =>
  `flex min-h-[44px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
    isActive
      ? "bg-deep text-ivory shadow-xs"
      : "text-forest hover:bg-sage/45 hover:text-deep"
  }`;
const tabLink = ({ isActive }) =>
  `flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-xs font-semibold transition ${
    isActive ? "bg-deep text-ivory" : "text-forest hover:bg-sage/40"
  }`;
const moreLink = ({ isActive }) =>
  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
    isActive ? "bg-deep text-ivory" : "text-forest hover:bg-sage/45 hover:text-deep"
  }`;

function trapFocus(container, event) {
  if (event.key !== "Tab" || !container) return;
  const focusables = [...container.querySelectorAll(FOCUSABLE_SELECTOR)];
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Desktop: sidebar. Phone and tablet: top bar plus a bottom tab bar with More drawer (easy to reach with a thumb). */
export default function AppLayout() {
  const { profile, logout } = useAuth();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const moreMenuRef = useRef(null);
  const moreButtonRef = useRef(null);
  const firstMoreLinkRef = useRef(null);

  const logoutDialogRef = useRef(null);
  const logoutCancelRef = useRef(null);
  const logoutTriggerRef = useRef(null);

  const moreIsActive = MOBILE_MORE.some((item) => location.pathname === item.to);

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!moreOpen) return undefined;
    firstMoreLinkRef.current?.focus();

    function handlePointerDown(event) {
      if (moreMenuRef.current?.contains(event.target) || moreButtonRef.current?.contains(event.target)) return;
      setMoreOpen(false);
      moreButtonRef.current?.focus();
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
        return;
      }
      trapFocus(moreMenuRef.current, event);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [moreOpen]);

  useEffect(() => {
    if (!logoutConfirmOpen) return undefined;
    logoutCancelRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setLogoutConfirmOpen(false);
        logoutTriggerRef.current?.focus();
        return;
      }
      trapFocus(logoutDialogRef.current, event);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [logoutConfirmOpen]);

  function openLogoutConfirm(event) {
    logoutTriggerRef.current = event.currentTarget;
    setMoreOpen(false);
    setLogoutConfirmOpen(true);
  }

  function closeLogoutConfirm() {
    setLogoutConfirmOpen(false);
    logoutTriggerRef.current?.focus();
  }

  async function confirmLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  }

  function closeMoreWithFocus() {
    setMoreOpen(false);
    moreButtonRef.current?.focus();
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-ivory lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-deep focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside className="hidden border-r border-sage bg-white/95 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:p-5">
        <Link
          to="/dashboard"
          aria-label="BiteWise dashboard"
          className="inline-flex self-start rounded-xl"
        >
          <Logo size={38} />
        </Link>
        <p className="mt-8 px-3.5 text-xs font-bold uppercase tracking-[0.14em] text-muted">
          Workspace
        </p>
        <nav aria-label="Main" className="mt-2 grid gap-1">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={sideLink}>
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-sage/80 bg-ivory/70 p-3.5">
          <p className="truncate text-sm font-bold text-deep">{profile?.full_name}</p>
          <p className="truncate text-xs text-muted">{profile?.email}</p>
          <button
            type="button"
            onClick={openLogoutConfirm}
            className="mt-2.5 inline-flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-deep transition hover:bg-white"
          >
            <LogOut className="h-4 w-4 text-brand" aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-sage bg-ivory/95 px-4 py-3 backdrop-blur-sm sm:px-5 lg:hidden">
          <Link
            to="/dashboard"
            aria-label="BiteWise dashboard"
            className="inline-flex rounded-xl"
          >
            <Logo size={34} />
          </Link>
          <button
            type="button"
            onClick={openLogoutConfirm}
            aria-label="Log out"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-deep hover:bg-sage/45"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl px-4 py-6 pb-28 outline-none sm:px-6 sm:py-8 lg:px-10 lg:py-10 lg:pb-12"
        >
          <Outlet />
        </main>
      </div>

      {moreOpen && (
        <div className="fixed inset-0 z-20 bg-deep/15 lg:hidden" aria-hidden="true" />
      )}

      <nav
        aria-label="Mobile main"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-1 border-t border-sage bg-white/95 px-2 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:hidden"
      >
        {MOBILE_PRIMARY.map(({ to, label, shortLabel, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={shortLabel !== label ? label : undefined}
            className={tabLink}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="max-w-full truncate">{shortLabel}</span>
          </NavLink>
        ))}
        <button
          ref={moreButtonRef}
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          aria-controls="mobile-more-menu"
          aria-haspopup="dialog"
          className={`flex min-h-[44px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-xs font-semibold transition ${
            moreOpen || moreIsActive ? "bg-deep text-white" : "text-deep hover:bg-forest/5"
          }`}
        >
          <Ellipsis className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="max-w-full truncate">More</span>
        </button>
      </nav>

      {moreOpen && (
        <div
          id="mobile-more-menu"
          ref={moreMenuRef}
          role="dialog"
          aria-modal="true"
          aria-label="More navigation destinations"
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3 z-30 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-sage bg-white p-2 shadow-lg lg:hidden"
        >
          <div className="mb-1 flex items-center justify-between py-1 pl-3 pr-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">More</span>
            <button
              type="button"
              onClick={closeMoreWithFocus}
              aria-label="Close more menu"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-deep hover:bg-forest/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-1">
            {MOBILE_MORE.map(({ to, label, Icon }, index) => (
              <NavLink
                key={to}
                ref={index === 0 ? firstMoreLinkRef : undefined}
                to={to}
                onClick={() => setMoreOpen(false)}
                className={moreLink}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
            <button
              type="button"
              onClick={openLogoutConfirm}
              className="mt-1 flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-xl border-t border-forest/10 px-3.5 py-2.5 text-sm font-semibold text-deep hover:bg-forest/10"
            >
              <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}

      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-deep/30 p-4 backdrop-blur-xs">
          <div
            ref={logoutDialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            aria-describedby="logout-confirm-desc"
            className="w-full max-w-sm rounded-3xl border border-forest/15 bg-white p-6 shadow-xl"
          >
            <h2 id="logout-confirm-title" className="font-display text-xl font-bold text-deep">
              Log out of BiteWise?
            </h2>
            <p id="logout-confirm-desc" className="mt-2 text-sm text-muted">
              You will need to sign back in to view your diary, scan meals, or check your targets.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                ref={logoutCancelRef}
                variant="secondary"
                onClick={closeLogoutConfirm}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={loggingOut}
                onClick={confirmLogout}
                className="min-h-[44px]"
              >
                Confirm log out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
