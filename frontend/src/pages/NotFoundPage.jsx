import { Link } from "react-router-dom";
import { buttonClasses } from "../components/Button";
import { useAuth } from "../hooks/useAuth";

export default function NotFoundPage() {
  const auth = useAuth();
  const signedIn = auth?.status === "authenticated";
  const target = signedIn ? "/dashboard" : "/";
  const label = signedIn ? "Back to Dashboard" : "Back to home";

  return (
    <main id="main-content" className="mx-auto max-w-xl px-5 py-24 text-center">
      <div className="rounded-3xl border border-sage bg-white p-8 shadow-xs sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">404</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-deep">Page not found</h1>
        <p className="mt-3 text-forest">That address does not exist in BiteWise.</p>
        <Link to={target} className={buttonClasses({ variant: "primary", className: "mt-6 min-h-[44px]" })}>
          {label}
        </Link>
      </div>
    </main>
  );
}
