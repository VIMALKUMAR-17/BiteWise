/** Elevated pure-white Botanical Premium surface card with muted sage hairline border. */
export function SurfaceCard({ as: Tag = "section", className = "", children, ...props }) {
  return (
    <Tag
      className={`min-w-0 rounded-3xl border border-sage bg-white p-5 shadow-[0_1px_3px_rgba(18,61,43,0.05)] sm:p-6 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

/** High-contrast Deep Forest Green command card for primary daily focus. */
export function HeroCard({ as: Tag = "section", className = "", children, ...props }) {
  return (
    <Tag
      className={`min-w-0 rounded-3xl bg-deep p-6 text-ivory shadow-[0_16px_40px_rgba(18,61,43,0.14)] sm:p-8 ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
