import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";

const STYLES = {
  error: { box: "bg-red-50 text-red-900 ring-red-700/30", Icon: CircleAlert, role: "alert" },
  warning: { box: "bg-amber-50 text-amber-950 ring-accent/60", Icon: TriangleAlert, role: "note" },
  success: { box: "bg-sage/45 text-deep ring-brand/35", Icon: CircleCheck, role: "status" },
  info: { box: "bg-ivory text-deep ring-sage", Icon: Info, role: "status" },
};

export default function Alert({ kind = "error", className = "", children }) {
  if (!children) return null;
  const { box, Icon, role } = STYLES[kind] ?? STYLES.error;
  const live = role === "alert" ? "assertive" : "polite";
  return (
    <div role={role} aria-live={live} className={`flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm ring-1 ${box} ${className}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
