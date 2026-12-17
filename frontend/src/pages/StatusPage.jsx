import { RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../components/Button";
import { LogoMark } from "../components/Logo";
import StatusRow from "../components/StatusRow";
import { useHealth } from "../hooks/useHealth";

export default function StatusPage() {
  const { data, error, loading, refresh } = useHealth();

  const apiReachable = Boolean(data);
  const dbOk = data?.database?.connected;
  const svc = data?.services;

  const rows = [
    {
      name: "Frontend",
      state: "ok",
      detail: "You are looking at the React app, served by Vite.",
    },
    {
      name: "Django API",
      state: loading ? "loading" : apiReachable ? "ok" : "error",
      detail: apiReachable ? "The backend answered /api/health/." : error,
      fix: !loading && !apiReachable ? "In a terminal: cd backend, activate the virtual environment, then python manage.py runserver" : null,
    },
    {
      name: "PostgreSQL",
      state: loading ? "loading" : dbOk ? "ok" : "error",
      detail: dbOk ? data.database.version : apiReachable ? data.database.error : "Unknown until the API is reachable.",
      fix: !loading && apiReachable && !dbOk ? "Check the DB_ values in backend/.env and that PostgreSQL is running." : null,
    },
    {
      name: "AI food scanner & assistant",
      state: loading || !apiReachable ? (loading ? "loading" : "warn") : svc?.ai_configured ? "ok" : "warn",
      detail: svc?.ai_configured
        ? `Provider "${svc.ai_provider}" has an API key on the server.`
        : "No API key yet. The food scanner will show a configuration error rather than invent results.",
      fix: svc && !svc.ai_configured ? "Configure the AI provider key in backend/.env, then restart Django. Steps are in the README." : null,
    },
    {
      name: "USDA FoodData Central",
      state: loading || !apiReachable ? (loading ? "loading" : "warn") : svc?.usda_configured ? "ok" : "warn",
      detail: svc?.usda_configured
        ? "USDA API key found on the server."
        : "No USDA key yet. External USDA food search requires this key.",
      fix: svc && !svc.usda_configured ? "Add USDA_API_KEY to backend/.env. Steps are in the README." : null,
    },
  ];

  return (
    <main id="main-content" className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-16">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/" aria-label="BiteWise home" className="inline-flex items-center gap-5 rounded-2xl">
          <LogoMark size={72} animated />
          <div>
            <h1 className="font-display text-4xl font-bold tracking-tight text-deep sm:text-5xl">BiteWise</h1>
            <p className="mt-1 text-lg font-medium text-forest">Snap • Track • Thrive</p>
          </div>
        </Link>
        <Link to="/" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-deep underline underline-offset-4 hover:text-forest">
          Back to home
        </Link>
      </header>

      <section className="mt-10 rounded-3xl border border-sage bg-white p-6 shadow-xs sm:p-8" aria-labelledby="check-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Diagnostics</p>
            <h2 id="check-heading" className="mt-1 font-display text-2xl font-bold text-deep">
              System check
            </h2>
            <p className="mt-1 text-sm text-muted">Live connection status for BiteWise services.</p>
          </div>
          <Button
            onClick={refresh}
            disabled={loading}
            className="min-h-[44px] shrink-0"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Check again
          </Button>
        </div>

        <ul className="mt-6 divide-y divide-sage border-y border-sage">
          {rows.map((r) => (
            <StatusRow key={r.name} {...r} />
          ))}
        </ul>
      </section>
    </main>
  );
}
