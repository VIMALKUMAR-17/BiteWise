import { Outlet } from "react-router-dom";
import { Logo, LogoMark } from "../components/Logo";

/** Split screen for login and register: brand panel on the left (large screens), form on the right. */
export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[5fr_6fr]">
      <aside className="relative hidden overflow-hidden bg-deep p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo tone="light" size={40} />
        <svg aria-hidden="true" viewBox="0 0 400 400" className="pointer-events-none absolute -right-24 top-1/2 h-[28rem] w-[28rem] -translate-y-1/2 text-white/10">
          <g fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round">
            <path d="M40 120V60a20 20 0 0 1 20-20h60M280 40h60a20 20 0 0 1 20 20v60M360 280v60a20 20 0 0 1-20 20h-60M120 360H60a20 20 0 0 1-20-20v-60" />
            <circle cx="200" cy="200" r="90" />
            <circle cx="200" cy="200" r="55" />
          </g>
        </svg>
        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-bold leading-tight tracking-tight">Photograph your plate. Know what is in it.</h2>
          <p className="mt-4 text-lg text-white/85">
            BiteWise names each food, estimates the portion, and adds up your nutrition. You review every number before it is saved.
          </p>
        </div>
        <p className="relative text-sm text-white/70">Estimates from photos are approximate. Always check before you save.</p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark size={44} />
            <span className="font-display text-2xl font-bold text-deep">BiteWise</span>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
