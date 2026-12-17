import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Droplets,
  Menu,
  Scale,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { Logo } from "../components/Logo";

const PREVIEW_STEPS = [
  {
    id: "capture",
    step: "01",
    label: "Capture plate",
    summary:
      "Snap any home-cooked plate, thali, or packaged dish—or upload from your camera roll.",
  },
  {
    id: "review",
    step: "02",
    label: "Verify portions & match",
    summary:
      "Review detected ingredients, swap USDA or catalog food matches, and scale gram weights before saving.",
  },
  {
    id: "diary",
    step: "03",
    label: "Confirmed daily log",
    summary:
      "Your confirmed meal updates daily calories, macros, and hydration totals without silent guesses.",
  },
];

const SAMPLE_SCAN_ITEMS = [
  { name: "Yellow Lentil Dal (Toor)", grams: 180, kcal: 198, protein: 11.2, carbs: 31.4, fat: 3.1 },
  { name: "Steamed Rice & Lentil Idli (2 pcs)", grams: 130, kcal: 186, protein: 6.4, carbs: 37.8, fat: 0.8 },
  { name: "Sauteed Green Beans & Sesame", grams: 95, kcal: 74, protein: 2.3, carbs: 7.2, fat: 4.1 },
];

const FEATURE_CARDS = [
  {
    eyebrow: "AI Vision + Review",
    title: "Food recognition that waits for your approval.",
    description:
      "AI estimates portions in grams and ranks USDA or custom catalog matches. Swap an item or refine weight on one calm review screen—nothing logs until you confirm.",
    image: "/images/meal-lunch.jpg",
    imageAlt: "Rice, golden lentil dal, sauteed greens, and fresh cucumber slices arranged in bowls",
    highlights: [
      "Side-by-side photo and verified gram editor",
      "Compact match switcher without overwhelming lists",
      "Manual entry fallback whenever lighting is tricky",
    ],
    ctaLabel: "Try AI scanner",
    ctaTo: "/scanner",
    icon: ScanLine,
  },
  {
    eyebrow: "Structured Diary",
    title: "Breakfast, Lunch, Dinner, and Snacks at a glance.",
    description:
      "Navigate past days without losing your place, see live macro budgets recalibrate as you build a meal, and import catalog foods cleanly.",
    image: "/images/meal-breakfast.jpg",
    imageAlt: "Oatmeal and yogurt bowl topped with sliced banana, berries, and almonds",
    highlights: [
      "Live remaining calories, protein, carbs, fat, and fiber",
      "Editable logged quantities per food row",
      "Clear date navigation locked from future entries",
    ],
    ctaLabel: "Open food diary",
    ctaTo: "/diary",
    icon: BookOpen,
  },
  {
    eyebrow: "Weight & Hydration",
    title: "Daily water rhythm and 90-day weight perspective.",
    description:
      "Tap quick-add hydration chips in milliliters, track target completion throughout the day, and review body-weight trends alongside caloric intake.",
    image: "/images/meal-dinner.jpg",
    imageAlt: "Herb-roasted paneer and sweet potato served with millet and fresh leafy greens",
    highlights: [
      "One-tap 250 ml, 500 ml, and 750 ml water logging",
      "Interactive trend visualization plus accessible tables",
      "Targets calibrated to your current and goal weight",
    ],
    ctaLabel: "Start tracking",
    ctaTo: "/register",
    icon: Droplets,
  },
  {
    eyebrow: "Diary-Aware Assistant",
    title: "Ask nutrition questions grounded in your real logs.",
    description:
      "Discuss food swaps, macro gaps, and balanced meal ideas in persistent conversation threads informed by the meals you actually ate.",
    image: "/images/meal-snack.jpg",
    imageAlt: "Fresh sliced avocado, crisp green apple wedges, walnuts, and roasted almonds",
    highlights: [
      "Context from recent diary entries and targets",
      "Starter prompts for everyday balance and protein pairing",
      "Educational support—never clinical claims",
    ],
    ctaLabel: "Create your account",
    ctaTo: "/register",
    icon: Sparkles,
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    icon: Scale,
    title: "Calibrate personal targets",
    body: "A transparent 3-step onboarding uses your age, height, weight, activity level, and goal with the Mifflin-St Jeor equation to set daily calorie, macro, and water targets.",
  },
  {
    num: "02",
    icon: Camera,
    title: "Scan, search, and verify",
    body: "Capture a dish with the AI scanner, search USDA and regional catalog staples, or save custom meals—with live gram scaling and explicit confirmation.",
  },
  {
    num: "03",
    icon: Utensils,
    title: "Read real weekly patterns",
    body: "Monitor calorie adherence, macro ratios, 90-day weight progress, and daily water goals from one unified command center.",
  },
];

function SectionEyebrow({ children, tone = "light" }) {
  const dark = tone === "dark";
  return (
    <div
      className={`inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] ${
        dark ? "text-sage" : "text-brand"
      }`}
    >
      <span className={`h-px w-7 ${dark ? "bg-accent" : "bg-brand"}`} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export default function LandingPage() {
  const [activeStep, setActiveStep] = useState("review");
  const [portionScale, setPortionScale] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const menuPanelRef = useRef(null);
  const firstMenuLinkRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    firstMenuLinkRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key === "Tab" && menuPanelRef.current) {
        const focusables = [
          ...menuPanelRef.current.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          ),
        ];
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    function handlePointerDown(event) {
      if (
        menuPanelRef.current?.contains(event.target) ||
        menuButtonRef.current?.contains(event.target)
      ) {
        return;
      }
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  const scaledItems = SAMPLE_SCAN_ITEMS.map((item) => ({
    ...item,
    grams: Math.round(item.grams * portionScale),
    kcal: Math.round(item.kcal * portionScale),
    protein: Number((item.protein * portionScale).toFixed(1)),
    carbs: Number((item.carbs * portionScale).toFixed(1)),
    fat: Number((item.fat * portionScale).toFixed(1)),
  }));

  const previewTotals = scaledItems.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.kcal,
      protein: Number((acc.protein + item.protein).toFixed(1)),
      carbs: Number((acc.carbs + item.carbs).toFixed(1)),
      fat: Number((acc.fat + item.fat).toFixed(1)),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const selectedPreview = PREVIEW_STEPS.find((s) => s.id === activeStep) ?? PREVIEW_STEPS[1];

  return (
    <div className="min-h-screen overflow-x-clip bg-ivory text-deep">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-sage bg-ivory/95 backdrop-blur-md">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12"
        >
          <Link to="/" aria-label="BiteWise home" className="shrink-0">
            <Logo size={38} />
          </Link>

          <div className="hidden items-center gap-8 text-sm font-semibold text-forest md:flex">
            <a href="#product-preview" className="transition hover:text-brand">
              Scanner preview
            </a>
            <a href="#how-it-works" className="transition hover:text-brand">
              How it works
            </a>
            <a href="#features" className="transition hover:text-brand">
              Features
            </a>
            <a href="#standards" className="transition hover:text-brand">
              Standards
            </a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-semibold text-deep transition hover:bg-sage/55"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-deep px-6 py-2.5 text-sm font-semibold text-ivory shadow-sm transition hover:bg-brand"
            >
              Start tracking
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            aria-controls="landing-mobile-menu"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-sage bg-white text-deep transition hover:bg-sage/40 md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </nav>

        {menuOpen && (
          <div
            id="landing-mobile-menu"
            ref={menuPanelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="absolute inset-x-0 top-full z-40 grid gap-1 border-b border-sage bg-ivory px-6 py-5 shadow-xl md:hidden"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                Navigation
              </span>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  menuButtonRef.current?.focus();
                }}
                aria-label="Close navigation menu"
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-sage bg-white text-deep hover:bg-sage/45"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <a
              ref={firstMenuLinkRef}
              href="#product-preview"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-semibold text-deep hover:bg-white"
            >
              Scanner preview
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-semibold text-deep hover:bg-white"
            >
              How it works
            </a>
            <a
              href="#features"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-semibold text-deep hover:bg-white"
            >
              Features
            </a>
            <a
              href="#standards"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-semibold text-deep hover:bg-white"
            >
              Standards
            </a>
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-semibold text-deep hover:bg-white"
            >
              Log in
            </Link>
            <Link
              to="/register"
              onClick={() => setMenuOpen(false)}
              className="mt-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-deep px-5 py-3 text-center text-sm font-semibold text-ivory hover:bg-brand"
            >
              Create your account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </header>

      {menuOpen && (
        <div
          className="fixed inset-0 z-20 bg-deep/30 backdrop-blur-[1px] md:hidden"
          aria-hidden="true"
          onClick={() => {
            setMenuOpen(false);
            menuButtonRef.current?.focus();
          }}
        />
      )}

      <main>
        {/* Editorial Hero */}
        <section className="mx-auto max-w-[1380px] px-5 pb-16 pt-10 sm:px-8 sm:pt-14 lg:px-12 lg:pb-24 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-sage bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-brand shadow-xs">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                Botanical nutrition intelligence
              </div>

              <h1 className="mt-6 font-display text-[2.75rem] font-extrabold leading-[0.98] tracking-[-0.03em] text-deep sm:text-6xl lg:text-[4.25rem]">
                Every meal understood,{" "}
                <span className="text-brand">nothing logged blind.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-forest sm:text-lg">
                BiteWise brings together AI meal photography recognition, searchable USDA and
                regional food records, daily calorie and macro budgets, and hydration tracking in one
                calm nutrition workspace—always confirmed by you before logging.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/register"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-deep px-7 py-3.5 text-base font-semibold text-ivory shadow-sm transition hover:bg-brand active:scale-[0.98]"
                >
                  Start tracking
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#product-preview"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full border border-deep/25 bg-white px-6 py-3.5 text-base font-semibold text-deep transition hover:border-brand hover:text-brand active:scale-[0.98]"
                >
                  <ScanLine className="h-4 w-4 text-brand" aria-hidden="true" />
                  Explore scanner
                </a>
              </div>

              <dl className="mt-10 grid gap-4 border-t border-sage pt-7 sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    Formula transparency
                  </dt>
                  <dd className="mt-1 font-display text-base font-bold text-deep">
                    Mifflin-St Jeor targets
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    Food catalog
                  </dt>
                  <dd className="mt-1 font-display text-base font-bold text-deep">
                    USDA + regional meals
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                    Logging control
                  </dt>
                  <dd className="mt-1 font-display text-base font-bold text-deep">
                    Verified on review
                  </dd>
                </div>
              </dl>
            </div>

            {/* Editorial Photography + Illustrative Product Telemetry */}
            <div className="lg:col-span-6">
              <div className="rounded-[2rem] border border-sage bg-white p-3.5 shadow-[0_24px_60px_-24px_rgba(18,61,43,0.2)] sm:p-4">
                <div className="relative overflow-hidden rounded-[1.5rem] bg-sage/30">
                  <img
                    src="/images/hero-meal.jpg"
                    alt="Warm harvest grain bowl with roasted sweet potato, avocado slices, chickpeas, greens, lime, and pumpkin seeds"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-deep/90 px-3.5 py-1.5 text-xs font-semibold text-ivory backdrop-blur-xs">
                    <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    Illustrative bowl preview
                  </div>
                </div>

                {/* Elevated Daily Snapshot Card below image frame */}
                <div className="mt-3.5 rounded-[1.35rem] bg-deep p-5 text-ivory sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-sage">
                        Sample diary entry · Lunch
                      </p>
                      <p className="mt-0.5 font-display text-lg font-bold text-white">
                        Roasted Grain & Avocado Harvest Bowl
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-1.5 text-right tabular-nums">
                      <span className="font-display text-xl font-extrabold text-white">540</span>{" "}
                      <span className="text-xs font-medium text-sage">kcal (sample)</span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-white/8 px-3 py-2.5 tabular-nums">
                      <p className="text-xs text-sage">Protein</p>
                      <p className="mt-0.5 font-display text-base font-bold text-white">21.5 g</p>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
                        <div className="h-full w-3/4 rounded-full bg-brand" />
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/8 px-3 py-2.5 tabular-nums">
                      <p className="text-xs text-sage">Carbs</p>
                      <p className="mt-0.5 font-display text-base font-bold text-white">56.0 g</p>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
                        <div className="h-full w-4/5 rounded-full bg-accent" />
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/8 px-3 py-2.5 tabular-nums">
                      <p className="text-xs text-sage">Fat</p>
                      <p className="mt-0.5 font-display text-base font-bold text-white">24.2 g</p>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
                        <div className="h-full w-2/3 rounded-full bg-sage" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Product Preview */}
        <section
          id="product-preview"
          className="scroll-mt-24 border-y border-sage bg-deep py-16 text-ivory sm:py-24"
        >
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <SectionEyebrow tone="dark">Interactive Product Preview</SectionEyebrow>
                <h2 className="mt-4 max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-5xl">
                  One calm review step between camera capture and your diary.
                </h2>
              </div>
              <Link
                to="/scanner"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 self-start rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Open live scanner workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
              {/* Step selector + narrative */}
              <div className="space-y-4 lg:col-span-5">
                {PREVIEW_STEPS.map((step) => {
                  const active = step.id === activeStep;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActiveStep(step.id)}
                      aria-pressed={active}
                      className={`w-full cursor-pointer rounded-2xl border p-5 text-left transition ${
                        active
                          ? "border-accent bg-white text-deep shadow-lg"
                          : "border-white/15 bg-white/5 text-ivory hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold uppercase tracking-[0.14em] tabular-nums ${
                            active ? "text-brand" : "text-accent"
                          }`}
                        >
                          Step {step.step}
                        </span>
                        {active && (
                          <span className="rounded-full bg-sage/50 px-2.5 py-0.5 text-xs font-semibold text-deep">
                            Viewing
                          </span>
                        )}
                      </div>
                      <h3
                        className={`mt-1.5 font-display text-xl font-bold ${
                          active ? "text-deep" : "text-white"
                        }`}
                      >
                        {step.label}
                      </h3>
                      <p className={`mt-2 text-sm leading-relaxed ${active ? "text-forest" : "text-sage"}`}>
                        {step.summary}
                      </p>
                    </button>
                  );
                })}

                <div className="rounded-2xl border border-white/15 bg-white/6 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-sage">
                      Test portion scaling (illustrative)
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-accent tabular-nums">
                      {portionScale}x serving
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Sample portion multiplier">
                    {[
                      { label: "0.75x Light", val: 0.75 },
                      { label: "1x Plate", val: 1 },
                      { label: "1.5x Hearty", val: 1.5 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setPortionScale(opt.val)}
                        aria-pressed={portionScale === opt.val}
                        className={`min-h-[44px] cursor-pointer rounded-xl px-3 text-xs font-semibold transition ${
                          portionScale === opt.val
                            ? "bg-accent text-deep"
                            : "bg-white/10 text-white hover:bg-white/20"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive preview canvas */}
              <div className="rounded-3xl border border-white/15 bg-ivory p-5 text-deep shadow-2xl sm:p-7 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sage pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">
                      {selectedPreview.step} · {selectedPreview.label}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold text-deep">
                      {activeStep === "diary"
                        ? "Confirmed Daily Command Summary"
                        : "South Indian Lunch Plate · Illustrative Review"}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sage/60 px-3 py-1 text-xs font-semibold text-deep">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    {activeStep === "diary"
                      ? "Confirmed & logged"
                      : "User confirmation required"}
                  </span>
                </div>

                {activeStep === "diary" ? (
                  <div className="mt-6 space-y-5">
                    <div className="grid gap-4 rounded-2xl bg-deep p-5 text-ivory sm:grid-cols-4 tabular-nums">
                      <div>
                        <p className="text-xs text-sage">Sample meal kcal</p>
                        <p className="mt-1 font-display text-3xl font-extrabold text-white">
                          {previewTotals.kcal}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-sage">Protein</p>
                        <p className="mt-1 font-display text-2xl font-bold text-white">
                          {previewTotals.protein} g
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-sage">Carbohydrates</p>
                        <p className="mt-1 font-display text-2xl font-bold text-white">
                          {previewTotals.carbs} g
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-sage">Fat</p>
                        <p className="mt-1 font-display text-2xl font-bold text-white">
                          {previewTotals.fat} g
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {["Breakfast", "Lunch", "Dinner", "Snacks"].map((slot) => {
                        const logged = slot === "Lunch";
                        return (
                          <div
                            key={slot}
                            className={`rounded-2xl border p-4 ${
                              logged ? "border-brand bg-white" : "border-sage bg-white/70"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-display text-base font-bold text-deep">
                                {slot}
                              </span>
                              <span className="text-xs font-semibold text-muted tabular-nums">
                                {logged ? `${previewTotals.kcal} kcal` : "Ready to log"}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-forest">
                              {logged
                                ? "Yellow Lentil Dal, Steamed Idli, Sauteed Green Beans"
                                : "Scan a plate or add from USDA & custom catalog"}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 grid gap-6 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <div className="overflow-hidden rounded-2xl border border-sage bg-white">
                        <img
                          src="/images/scanner-plate.jpg"
                          alt="Overhead ceramic plate with yellow lentil dal in a small bowl, two steamed idlis, and sauteed green beans with sesame seeds"
                          className="aspect-square w-full object-cover"
                        />
                      </div>
                      <p className="mt-2.5 text-xs text-muted">
                        Sample dish photo for workflow illustration.
                      </p>
                    </div>

                    <div className="space-y-3 sm:col-span-7">
                      {scaledItems.map((row) => (
                        <div
                          key={row.name}
                          className="rounded-2xl border border-sage bg-white p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-deep">{row.name}</p>
                              <p className="mt-0.5 text-xs text-muted tabular-nums">
                                {activeStep === "capture"
                                  ? `Estimated portion: ${row.grams} g`
                                  : `Verified match · ${row.grams} g`}
                              </p>
                            </div>
                            <span className="font-display text-base font-bold text-brand tabular-nums">
                              {row.kcal} kcal
                            </span>
                          </div>
                          {activeStep === "review" && (
                            <p className="mt-2 border-t border-sage/60 pt-2 text-xs text-forest tabular-nums">
                              P {row.protein}g · C {row.carbs}g · F {row.fat}g
                            </p>
                          )}
                        </div>
                      ))}

                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage bg-sage/35 px-4 py-3 tabular-nums">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-muted">
                            Preview meal total
                          </span>
                          <p className="font-display text-lg font-extrabold text-deep">
                            {previewTotals.kcal} kcal · {previewTotals.protein}g protein
                          </p>
                        </div>
                        <Link
                          to="/register"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-deep"
                        >
                          Log in BiteWise
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="scroll-mt-24 mx-auto max-w-[1380px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12"
        >
          <div className="max-w-2xl">
            <SectionEyebrow>Daily Rhythm</SectionEyebrow>
            <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-[-0.02em] text-deep sm:text-5xl">
              Built around clarity at every step.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-forest sm:text-lg">
              No clutter, no hidden calculations, and no silent auto-logging. Every target and every
              meal entry stays transparent.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.num}
                  className="flex flex-col justify-between rounded-3xl border border-sage bg-white p-7 shadow-xs transition hover:-translate-y-0.5 hover:border-brand/50"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-sage/45 text-brand">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-2xl font-extrabold text-sage tabular-nums">
                        {item.num}
                      </span>
                    </div>
                    <h3 className="mt-6 font-display text-2xl font-bold text-deep">{item.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-forest sm:text-base">
                      {item.body}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Feature Storytelling */}
        <section
          id="features"
          className="scroll-mt-24 border-t border-sage bg-white/75 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            <div className="max-w-2xl">
              <SectionEyebrow>Platform Capabilities</SectionEyebrow>
              <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-[-0.02em] text-deep sm:text-5xl">
                Tools for everyday plates and consistent habits.
              </h2>
            </div>

            <div className="mt-12 grid gap-8 lg:grid-cols-2">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <article
                    key={card.title}
                    className="flex overflow-hidden rounded-3xl border border-sage bg-white shadow-xs transition hover:border-brand/55"
                  >
                    <div className="grid flex-1 sm:grid-cols-12">
                      <div className="relative min-h-56 sm:col-span-5 sm:h-full">
                        <img
                          src={card.image}
                          alt={card.imageAlt}
                          className="h-56 w-full object-cover sm:absolute sm:inset-0 sm:h-full"
                        />
                      </div>
                      <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
                        <div>
                          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-brand">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            <span>{card.eyebrow}</span>
                          </div>
                          <h3 className="mt-3 font-display text-2xl font-bold leading-snug text-deep">
                            {card.title}
                          </h3>
                          <p className="mt-2.5 text-sm leading-relaxed text-forest">
                            {card.description}
                          </p>
                          <ul className="mt-4 space-y-2 text-xs text-forest sm:text-sm">
                            {card.highlights.map((bullet) => (
                              <li key={bullet} className="flex items-start gap-2">
                                <Check
                                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                                  aria-hidden="true"
                                />
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-6 pt-3">
                          <Link
                            to={card.ctaTo}
                            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-deep transition hover:text-brand"
                          >
                            {card.ctaLabel}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Transparency & Standards */}
        <section
          id="standards"
          className="scroll-mt-24 mx-auto max-w-[1380px] px-5 py-16 sm:px-8 lg:px-12"
        >
          <div className="rounded-3xl border border-sage bg-white p-7 sm:p-10">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <SectionEyebrow>Accuracy & Boundaries</SectionEyebrow>
                <h2 className="mt-3 font-display text-2xl font-bold text-deep sm:text-3xl">
                  Honest nutrition telemetry for daily awareness.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-forest sm:text-base">
                  BiteWise pairs standard BMR/TDEE calculations with USDA food records and user-reviewed
                  AI estimates. Values vary with preparation and cooking oils—which is why BiteWise
                  always invites your confirmation before saving, and never substitutes for medical
                  or clinical guidance.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                <Link
                  to="/status"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-sage bg-ivory px-5 py-2.5 text-sm font-semibold text-deep transition hover:border-brand"
                >
                  System status
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-deep"
                >
                  Begin profile setup
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Closing Forest CTA */}
        <section className="mx-auto max-w-[1380px] px-5 pb-16 sm:px-8 lg:px-12 lg:pb-24">
          <div className="overflow-hidden rounded-[2.25rem] bg-deep px-7 py-12 text-ivory shadow-xl sm:px-12 sm:py-16">
            <div className="h-1 w-16 rounded-full bg-accent" aria-hidden="true" />
            <div className="mt-6 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-5xl">
                  Ready to see your plate clearly?
                </h2>
                <p className="mt-4 text-base leading-relaxed text-sage sm:text-lg">
                  Create your BiteWise account to calibrate your targets, scan meals with control,
                  and build steadier daily habits.
                </p>
              </div>
              <div className="flex flex-wrap gap-3.5">
                <Link
                  to="/register"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-7 py-3.5 text-base font-semibold text-deep transition hover:bg-ivory"
                >
                  Start tracking free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex min-h-[48px] items-center rounded-full border border-white/25 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-white/10"
                >
                  Log in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-sage bg-ivory py-12 text-deep">
        <div className="mx-auto grid max-w-[1380px] gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-5">
            <Logo size={34} />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-forest">
              Calm, human-verified nutrition tracking across photo scanning, food diaries, weight
              trends, hydration, and conversational insights.
            </p>
            <p className="mt-3 text-xs text-muted">
              For informational nutrition awareness only. Not medical advice.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-sm font-medium text-forest">
                <li>
                  <a href="#product-preview" className="hover:text-brand">
                    Scanner preview
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-brand">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-brand">
                    Features
                  </a>
                </li>
                <li>
                  <Link to="/scanner" className="hover:text-brand">
                    AI Food Scanner
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                Workspace
              </h3>
              <ul className="mt-3 space-y-2 text-sm font-medium text-forest">
                <li>
                  <Link to="/dashboard" className="hover:text-brand">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/diary" className="hover:text-brand">
                    Food Diary
                  </Link>
                </li>
                <li>
                  <Link to="/analytics" className="hover:text-brand">
                    Nutrition Analytics
                  </Link>
                </li>
                <li>
                  <Link to="/tracking" className="hover:text-brand">
                    Weight & Water
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                Account
              </h3>
              <ul className="mt-3 space-y-2 text-sm font-medium text-forest">
                <li>
                  <Link to="/register" className="hover:text-brand">
                    Start tracking
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-brand">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link to="/status" className="hover:text-brand">
                    System status
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
