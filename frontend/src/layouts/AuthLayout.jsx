
import { Link, Outlet } from "react-router-dom";
import { Logo, LogoMark } from "../components/Logo";

/** Split screen for login and register: brand showcase panel on desktop, clean form column on right. */
export default function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-[5fr_6fr]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ivory focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-deep focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop brand panel */}
      <aside className="relative hidden overflow-hidden bg-deep p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-12">
        <Link
          to="/"
          aria-label="BiteWise home"
          className="relative inline-flex self-start rounded-xl"
        >
          <Logo tone="light" size={40} />
        </Link>

        <div className="relative my-8 max-w-md space-y-6">
          <div className="overflow-hidden rounded-3xl border border-white/15 bg-white/8 p-2.5 shadow-2xl backdrop-blur-xs">
            <img
              src="/images/hero-meal.jpg"
              alt="Fresh harvest bowl with roasted vegetables, grains, and avocado slices"
              className="aspect-[16/10] w-full rounded-2xl object-cover"
            />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">
              Human-verified nutrition
            </p>

            <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
              Photograph your plate. Know what is in it.
            </h2>

            <p className="mt-3 text-base leading-relaxed text-sage">
              BiteWise names each food, estimates the portion, and adds up
              your nutrition. You review every number before it is saved.
            </p>
          </div>
        </div>

        <p className="relative text-sm text-sage/85">
          Estimates from photos are approximate. Always check before you save.
        </p>
      </aside>

      {/* Authentication form */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex items-center justify-center bg-ivory px-5 py-10 outline-none"
      >
        <div className="w-full max-w-md rounded-3xl border border-sage bg-white p-6 shadow-xs sm:p-8">

          {/* Mobile logo */}
          <Link
            to="/"
            aria-label="BiteWise home"
            className="mb-7 inline-flex items-center gap-3 rounded-xl lg:hidden"
          >
            <LogoMark size={40} />
            <span className="font-display text-2xl font-bold text-deep">
              BiteWise
            </span>
          </Link>

          {/* Back to Home button */}
          <Link
            to="/"
            className="mb-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sage px-4 py-2 text-sm font-semibold text-deep transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep"
          >
            <span aria-hidden="true">←</span>
            Back to Home
          </Link>

          {/* Login / Register page */}
          <Outlet />
        </div>
      </main>
    </div>
  );
}
