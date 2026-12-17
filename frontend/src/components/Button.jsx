import { LoaderCircle } from "lucide-react";

const VARIANTS = {
  primary: "bg-deep text-white hover:bg-forest active:translate-y-px",
  botanical: "bg-brand text-white hover:bg-deep active:translate-y-px",
  secondary: "bg-white text-deep ring-1 ring-sage hover:bg-ivory active:translate-y-px",
  outline: "bg-transparent text-deep ring-1 ring-deep/25 hover:bg-sage/40 active:translate-y-px",
  subtle: "bg-sage/60 text-deep hover:bg-sage active:translate-y-px",
  danger: "bg-red-700 text-white hover:bg-red-800 active:translate-y-px",
  hero: "bg-ivory text-deep hover:bg-white active:translate-y-px",
  heroOutline: "text-ivory ring-1 ring-ivory/60 hover:bg-white/10 active:translate-y-px",
};

const SIZES = {
  sm: "px-4 py-2 text-xs min-h-[44px]",
  md: "px-5 py-2.5 text-sm min-h-[44px]",
  lg: "px-7 py-3 text-sm min-h-[48px]",
};

export function buttonClasses({ variant = "primary", size = "md", className = "" } = {}) {
  return `inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
    SIZES[size] ?? SIZES.md
  } ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`;
}

export default function Button({
  children,
  loading = false,
  variant = "primary",
  size = "md",
  className = "",
  disabled,
  ...props
}) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
