/**
 * BiteWise logo mark: a plate with a fork, a leaf, and an AI scanning frame.
 * `animated` adds a scan line that sweeps down the frame (disabled automatically
 * for people who prefer reduced motion, see index.css).
 */
export function LogoMark({ size = 40, animated = false, title = "BiteWise logo" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title}>
      <rect width="64" height="64" rx="16" fill="#16A34A" />
      {/* scanning frame corners */}
      <g fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
        <path d="M10 19V14a4 4 0 0 1 4-4h5" />
        <path d="M45 10h5a4 4 0 0 1 4 4v5" />
        <path d="M54 45v5a4 4 0 0 1-4 4h-5" />
        <path d="M19 54h-5a4 4 0 0 1-4-4v-5" />
      </g>
      {/* plate */}
      <circle cx="32" cy="32" r="12" fill="none" stroke="#fff" strokeWidth="2.5" />
      {/* fork */}
      <path
        d="M28 25v4a4 4 0 0 0 8 0v-4M32 25v15"
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* leaf */}
      <path d="M39 25c0-5 3-8 8-8 0 5-3 8-8 8z" fill="#F59E0B" />
      {animated && <rect className="scan-line" x="14" y="10" width="36" height="2.5" rx="1.25" fill="#FDE68A" />}
    </svg>
  );
}

export function Logo({ size = 36, tone = "dark" }) {
  const light = tone === "light";
  return (
    <span className="inline-flex items-center gap-3">
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-xl font-bold tracking-tight ${light ? "text-white" : "text-deep"}`}>BiteWise</span>
        <span className={`mt-1 text-xs font-medium ${light ? "text-white/80" : "text-forest/80"}`}>Snap • Track • Thrive</span>
      </span>
    </span>
  );
}
