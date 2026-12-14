import { LoaderCircle } from "lucide-react";

const VARIANTS = {
  primary: "bg-deep text-white hover:bg-forest",
  secondary: "bg-white text-deep ring-1 ring-forest/25 hover:bg-forest/5",
  outline: "bg-transparent text-deep ring-1 ring-forest/30 hover:bg-forest/5",
  subtle: "bg-forest/10 text-deep hover:bg-forest/15",
  danger: "bg-red-700 text-white hover:bg-red-800",
  hero: "bg-ivory text-deep hover:bg-white",
  heroOutline: "text-ivory ring-1 ring-ivory/65 hover:bg-white/10",
};

const SIZES = {
  sm: "px-3.5 py-2 text-xs min-h-[36px]",
  md: "px-5 py-2.5 text-sm min-h-[42px]",
};

export function buttonClasses({ variant = "primary", size = "md", className = "" } = {}) {
  return `inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${SIZES[size] ?? SIZES.md} ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`;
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
