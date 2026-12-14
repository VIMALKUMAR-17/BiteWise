import { CircleCheck, CircleX, LoaderCircle, TriangleAlert } from "lucide-react";

const STATES = {
  loading: { Icon: LoaderCircle, color: "text-forest/60", label: "Checking", spin: true },
  ok: { Icon: CircleCheck, color: "text-brand", label: "Working" },
  warn: { Icon: TriangleAlert, color: "text-accent", label: "Needs setup" },
  error: { Icon: CircleX, color: "text-red-700", label: "Not working" },
};

/** One line in the system check: what it is, its state, and what to do next. */
export default function StatusRow({ name, state, detail, fix }) {
  const { Icon, color, label, spin } = STATES[state];
  return (
    <li className="flex gap-4 py-5">
      <Icon className={`mt-0.5 h-6 w-6 shrink-0 ${color} ${spin ? "animate-spin" : ""}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-lg font-semibold text-deep">{name}</span>
          <span className="text-sm font-semibold text-forest">{label}</span>
        </p>
        {detail && <p className="mt-1 text-sm text-forest/85">{detail}</p>}
        {fix && (
          <p className="mt-2 rounded-lg bg-white px-3 py-2 text-sm text-forest ring-1 ring-forest/15">{fix}</p>
        )}
      </div>
    </li>
  );
}
