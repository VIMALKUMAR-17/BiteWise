import { useEffect, useRef, useState } from "react";
import { BookOpen, Bot, Camera, ChartColumn, Droplets, Ellipsis, LayoutDashboard, LogOut, UserRound, X } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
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

const sideLink = ({ isActive }) =>
  `flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${isActive ? "bg-deep text-white" : "text-deep hover:bg-forest/10"}`;
const tabLink = ({ isActive }) =>
  `flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-2 text-xs font-semibold transition ${isActive ? "bg-deep/8 text-deep" : "text-forest/85 hover:bg-forest/5 hover:text-deep"}`;
const moreLink = ({ isActive }) =>
  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${isActive ? "bg-deep text-white" : "text-deep hover:bg-forest/10"}`;

/** Desktop: sidebar. Phone and tablet: top bar plus a bottom tab bar with More drawer (easy to reach with a thumb). */
export default function AppLayout() {
  const { profile, logout } = useAuth();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreMenuRef = useRef(null);
  const moreButtonRef = useRef(null);
  const firstMoreLinkRef = useRef(null);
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
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [moreOpen]);

  function closeMoreWithFocus() {
    setMoreOpen(false);
    moreButtonRef.current?.focus();
  }

  return (
    <div className="min-h-screen overflow-x-clip lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden border-r border-forest/15 bg-white/75 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:p-5">
        <Logo size={38} />
        <nav aria-label="Main" className="mt-10 grid gap-1">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={sideLink}>
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-forest/15 pt-4">
          <p className="truncate text-sm font-semibold text-deep">{profile?.full_name}</p>
          <p className="truncate text-xs text-forest/80">{profile?.email}</p>
          <button
            type="button"
            onClick={logout}
            className="mt-2 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-1 py-2 text-sm font-semibold text-deep hover:underline"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-forest/15 bg-white/90 px-4 py-3 backdrop-blur-sm sm:px-5 lg:hidden">
          <Logo size={34} />
          <button
            type="button"
            onClick={logout}
            aria-label="Log out"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-deep hover:bg-forest/10"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-10 lg:py-10 lg:pb-12">
          <Outlet />
        </main>
      </div>

      {moreOpen && (
        <div className="fixed inset-0 z-20 bg-deep/15 lg:hidden" aria-hidden="true" />
      )}

      <nav
        aria-label="Mobile main"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-1 border-t border-forest/15 bg-white/95 px-2 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:hidden"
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
          aria-haspopup="true"
          className={`flex min-h-[44px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-2 text-xs font-semibold transition ${
            moreOpen || moreIsActive ? "bg-deep/8 text-deep" : "text-forest/85 hover:bg-forest/5 hover:text-deep"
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
          role="region"
          aria-label="More navigation destinations"
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3 z-30 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-forest/15 bg-white p-2 shadow-lg lg:hidden"
        >
          <div className="mb-1 flex items-center justify-between pl-3 pr-1 py-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-forest/80">More</span>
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
          </div>
        </div>
      )}
    </div>
  );
}
