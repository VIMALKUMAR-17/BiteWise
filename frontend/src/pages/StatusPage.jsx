import { RefreshCw } from "lucide-react";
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
      name: "Claude vision and assistant",
      state: loading || !apiReachable ? (loading ? "loading" : "warn") : svc.ai_configured ? "ok" : "warn",
      detail: svc?.ai_configured
        ? `Provider "${svc.ai_provider}" has an API key on the server.`
        : "No API key yet. The food scanner will show a configuration error rather than invent results.",
      fix: svc && !svc.ai_configured ? "Add ANTHROPIC_API_KEY to backend/.env, then restart Django. Steps are in the README." : null,
    },
    {
      name: "USDA FoodData Central",
      state: loading || !apiReachable ? (loading ? "loading" : "warn") : svc.usda_configured ? "ok" : "warn",
      detail: svc?.usda_configured
        ? "USDA API key found on the server."
        : "No USDA key yet. Food search needs it from Phase 4.",
      fix: svc && !svc.usda_configured ? "Add USDA_API_KEY to backend/.env. Steps are in the README." : null,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-16">
      <header className="flex items-center gap-5">
        <LogoMark size={72} animated />
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-deep sm:text-5xl">BiteWise</h1>
          <p className="mt-1 text-lg font-medium text-forest">Snap • Track • Thrive</p>
        </div>
      </header>

      <section className="mt-12" aria-labelledby="check-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="check-heading" className="font-display text-2xl font-semibold text-deep">
              System check
            </h2>
            <p className="mt-1 text-sm text-forest/85">Phase 1 foundation. Everything below is read live from the backend.</p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-deep px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Check again
          </button>
        </div>

        <ul className="mt-4 divide-y divide-forest/15 border-y border-forest/15">
          {rows.map((r) => (
            <StatusRow key={r.name} {...r} />
          ))}
        </ul>
      </section>
    </main>
  );
}
