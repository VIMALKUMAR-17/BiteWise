
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Leaf,
  Menu,
  ScanLine,
  Sparkles,
  X,
} from "lucide-react";
import { Logo, LogoMark } from "../components/Logo";

const ingredients = [
  {
    name: "Avocado",
    category: "FRUIT SPECIMEN · 001",
    description: "A naturally creamy fruit with unsaturated fats and fibre.",
    calories: 160,
    protein: "2.0 g",
    carbs: "8.5 g",
    fat: "14.7 g",
    fiber: "6.7 g",
    color: "#879C69",
    accent: "#D6DDBB",
    illustration: "avocado",
  },
  {
    name: "Banana",
    category: "FRUIT SPECIMEN · 002",
    description: "A familiar fruit containing carbohydrates and potassium.",
    calories: 89,
    protein: "1.1 g",
    carbs: "22.8 g",
    fat: "0.3 g",
    fiber: "2.6 g",
    color: "#D6A842",
    accent: "#F3DDA0",
    illustration: "banana",
  },
  {
    name: "Tomato",
    category: "VEGETABLE SPECIMEN · 003",
    description: "A juicy ingredient with fibre and naturally occurring lycopene.",
    calories: 18,
    protein: "0.9 g",
    carbs: "3.9 g",
    fat: "0.2 g",
    fiber: "1.2 g",
    color: "#B65B45",
    accent: "#E7B1A0",
    illustration: "tomato",
  },
];

function BotanicalArtwork({ kind }) {
  return (
    <svg
      viewBox="0 0 420 420"
      className="h-full w-full"
      role="img"
      aria-label={`${kind} botanical ingredient illustration`}
    >
      <circle cx="210" cy="210" r="168" fill="#E9E5D3" />
      <circle
        cx="210"
        cy="210"
        r="148"
        fill="none"
        stroke="#829276"
        strokeWidth="1"
        strokeDasharray="3 7"
      />
      <circle
        cx="210"
        cy="210"
        r="126"
        fill="none"
        stroke="#829276"
        strokeWidth="1"
        opacity=".6"
      />

      {kind === "avocado" && (
        <>
          <path d="M210 65 C165 85 115 175 139 254 C151 307 185 340 211 340 C238 340 271 307 283 254 C306 175 257 85 210 65Z" fill="#718B5D" stroke="#405F42" strokeWidth="2" />
          <path d="M210 83 C173 104 137 182 157 249 C169 290 190 317 211 318 C233 317 254 290 266 249 C284 182 247 104 210 83Z" fill="#D7D5A3" />
          <path d="M210 171 C172 171 159 223 172 263 C180 291 195 307 211 308 C229 307 242 291 251 263 C263 223 248 171 210 171Z" fill="#A9794B" />
          <path d="M195 188 C184 216 186 265 210 284" fill="none" stroke="#C39A68" strokeWidth="5" opacity=".65" />
          <path d="M211 66 C222 47 248 42 261 51 C248 72 229 79 211 66Z" fill="#718B5D" />
          <path d="M210 66 C221 55 237 49 253 50" fill="none" stroke="#405F42" strokeWidth="2" />
        </>
      )}

      {kind === "banana" && (
        <>
          <path d="M104 126 C130 258 219 318 318 204 C299 292 225 346 160 299 C106 260 86 192 104 126Z" fill="#D8B34D" stroke="#9E7C34" strokeWidth="3" />
          <path d="M104 126 C143 247 218 292 318 204" fill="none" stroke="#F4E1A0" strokeWidth="8" />
          <path d="M103 125 L91 112 L107 104 L118 124" fill="#5D7547" />
          <path d="M316 203 L327 194 L332 211 L318 218" fill="#5D7547" />
          <path d="M137 180 Q173 257 239 270" fill="none" stroke="#A98338" strokeWidth="2" opacity=".6" />
        </>
      )}

      {kind === "tomato" && (
        <>
          <path d="M210 106 C245 81 294 111 307 159 C332 221 291 303 211 318 C132 303 90 221 114 159 C128 111 176 81 210 106Z" fill="#BC5E46" stroke="#874232" strokeWidth="3" />
          <path d="M210 116 C205 89 180 80 159 90 C171 112 189 124 210 116Z" fill="#698451" />
          <path d="M210 116 C222 86 249 82 268 97 C249 119 230 128 210 116Z" fill="#698451" />
          <path d="M210 116 C213 94 207 78 194 67" fill="none" stroke="#526D43" strokeWidth="5" strokeLinecap="round" />
          <path d="M154 163 Q128 211 162 260" fill="none" stroke="#E5A18C" strokeWidth="8" strokeLinecap="round" opacity=".55" />
        </>
      )}

      <g fill="#526D43">
        <circle cx="79" cy="202" r="3" />
        <circle cx="342" cy="183" r="3" />
        <circle cx="292" cy="335" r="3" />
        <circle cx="124" cy="324" r="3" />
      </g>
    </svg>
  );
}

function SectionLabel({ children }) {
  return (
    <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#687B58]">
      <span className="h-px w-7 bg-[#9BA78A]" />
      {children}
    </div>
  );
}

export default function LandingPage() {
  const [selected, setSelected] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const item = ingredients[selected];

  return (
    <div className="min-h-screen overflow-hidden bg-[#F4EEDC] text-[#234B37]">
      {/* Navigation */}
      <header className="relative z-30 border-b border-[#234B37]/15">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 sm:px-8 lg:px-14"
        >
          <Link to="/" aria-label="BiteWise home">
            <Logo size={40} />
          </Link>

          <div className="hidden items-center gap-9 text-sm font-semibold md:flex">
            <a href="#atlas" className="hover:text-[#A06D2D]">The atlas</a>
            <a href="#how-it-works" className="hover:text-[#A06D2D]">How it works</a>
            <a href="#features" className="hover:text-[#A06D2D]">Discover</a>
          </div>

          <div className="hidden items-center gap-5 md:flex">
            <Link to="/login" className="text-sm font-semibold hover:text-[#A06D2D]">
              Log in
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-[#234B37] px-6 py-3 text-sm font-semibold text-[#F4EEDC] transition hover:bg-[#345E43]"
            >
              Start your journey <ArrowRight className="ml-2 inline h-4 w-4" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            className="rounded-full p-2 hover:bg-[#234B37]/10 md:hidden"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </nav>

        {menuOpen && (
          <div className="absolute inset-x-0 top-full grid gap-4 border-b border-[#234B37]/15 bg-[#F4EEDC] px-6 py-6 shadow-lg md:hidden">
            <a href="#atlas" onClick={() => setMenuOpen(false)}>The atlas</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#features" onClick={() => setMenuOpen(false)}>Discover</a>
            <Link to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
            <Link to="/register" onClick={() => setMenuOpen(false)} className="font-bold">Create your account →</Link>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="relative mx-auto grid max-w-[1440px] items-center gap-8 px-5 pb-12 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[1.02fr_.98fr] lg:px-14 lg:pb-16 lg:pt-16">
          <div className="relative z-10 max-w-2xl">
            <SectionLabel>YOUR PERSONAL NUTRITION ATLAS</SectionLabel>

            <h1 className="mt-6 font-display text-[clamp(3rem,6.3vw,5.8rem)] font-semibold leading-[.94] tracking-[-0.065em] text-[#234B37]">
              Know what
              <br />
              nourishes
              <br />
              <span className="font-semibold italic text-[#A06D2D]">you.</span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-[#49644F] sm:text-lg">
              A clearer way to understand what is on your plate.
              Discover food, explore its nutrition and build a record
              of the choices that move you forward.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex min-h-14 items-center gap-3 rounded-full bg-[#234B37] px-7 text-sm font-semibold text-[#F4EEDC] transition hover:-translate-y-1 hover:bg-[#345E43]"
              >
                Explore BiteWise <ArrowRight size={17} />
              </Link>
              <a href="#atlas" className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#234B37] underline decoration-[#A06D2D]/50 underline-offset-4">
                Explore the atlas <ArrowDown size={15} />
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-[#234B37]/20 pt-6 text-xs font-medium text-[#60765D]">
              <span className="flex items-center gap-2"><ScanLine size={15} /> AI-assisted food scanning</span>
              <span className="flex items-center gap-2"><BookOpen size={15} /> Nutrition tracking</span>
            </div>
          </div>

          {/* Ingredient specimen */}
          <div className="relative mx-auto w-full max-w-[590px]">
            <div className="absolute -right-4 top-10 h-36 w-36 rounded-full bg-[#D7D8BB]/60 blur-3xl" />
            <div className="relative rotate-[1deg] border border-[#234B37]/20 bg-[#F8F3E7] p-4 shadow-[0_24px_65px_rgba(35,75,55,0.10)] sm:p-7">
              <div className="flex items-start justify-between border-b border-[#234B37]/20 pb-4">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[.22em] text-[#71815E]">FIELD NOTE · 001</p>
                  <p className="mt-1 font-display text-xl font-semibold">The living pantry</p>
                </div>
                <LogoMark size={35} />
              </div>

              <div className="relative mx-auto aspect-square max-w-[390px] p-2">
                <BotanicalArtwork kind="avocado" />
                <span className="absolute left-0 top-[31%] bg-[#F8F3E7] px-2 py-1 text-[9px] uppercase tracking-widest text-[#60765D]">
                  Natural fibre
                </span>
                <span className="absolute bottom-[22%] right-0 bg-[#F8F3E7] px-2 py-1 text-[9px] uppercase tracking-widest text-[#60765D]">
                  Plant source
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[#234B37]/20 pt-4">
                <div>
                  <p className="font-display text-xl font-semibold">Avocado</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[.15em] text-[#71815E]">Per 100 grams · sample</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-3xl font-semibold text-[#A06D2D]">160</p>
                  <p className="text-[10px] uppercase tracking-widest text-[#71815E]">kcal</p>
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-[10px] uppercase tracking-[.18em] text-[#71815E]">
              A small window into the world of food
            </p>
          </div>
        </section>

        {/* Atlas / interactive specimen */}
        <section id="atlas" className="scroll-mt-10 bg-[#E9E5D3] py-20 sm:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
            <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
              <div>
                <SectionLabel>THE INGREDIENT ATLAS</SectionLabel>
                <h2 className="mt-6 max-w-xl font-display text-4xl font-semibold leading-tight tracking-[-.045em] sm:text-6xl">
                  Every ingredient has a story.
                </h2>
              </div>
              <p className="max-w-xl text-base leading-8 text-[#526B52] lg:justify-self-end">
                Nutrition becomes easier to explore when information
                has a place. Select a specimen to see an illustrative
                nutrition profile.
              </p>
            </div>

            <div className="mt-14 grid overflow-hidden border border-[#234B37]/20 bg-[#F8F3E7] lg:grid-cols-[.9fr_1.1fr]">
              <div className="border-b border-[#234B37]/20 p-6 sm:p-10 lg:border-b-0 lg:border-r">
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#71815E]">SELECT A SPECIMEN</p>
                <div className="mt-6 grid gap-2">
                  {ingredients.map((ingredient, index) => (
                    <button
                      key={ingredient.name}
                      type="button"
                      onClick={() => setSelected(index)}
                      aria-pressed={selected === index}
                      className={`flex items-center justify-between border-b border-[#234B37]/15 px-3 py-5 text-left transition ${
                        selected === index ? "bg-[#E9E5D3]" : "hover:bg-[#E9E5D3]/60"
                      }`}
                    >
                      <span>
                        <span className="block text-[9px] uppercase tracking-[.15em] text-[#71815E]">{ingredient.category}</span>
                        <span className="mt-1 block font-display text-2xl font-semibold">{ingredient.name}</span>
                      </span>
                      <ChevronRight size={19} className={selected === index ? "text-[#A06D2D]" : "text-[#71815E]"} />
                    </button>
                  ))}
                </div>
                <p className="mt-8 text-xs leading-6 text-[#71815E]">
                  Illustrative reference values only. Actual nutrition
                  depends on variety, preparation and serving size.
                </p>
              </div>

              <div className="grid items-center gap-6 p-6 sm:p-10 md:grid-cols-[.9fr_1.1fr]">
                <div className="mx-auto aspect-square w-full max-w-[260px]">
                  <BotanicalArtwork kind={item.illustration} />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#71815E]">{item.category}</p>
                  <h3 className="mt-3 font-display text-4xl font-semibold tracking-tight">{item.name}</h3>
                  <p className="mt-3 text-sm leading-7 text-[#60765D]">{item.description}</p>
                  <div className="mt-7 border-y border-[#234B37]/20 py-5">
                    <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#71815E]">ENERGY · PER 100 G</p>
                    <p className="mt-1 font-display text-5xl font-semibold text-[#A06D2D]">
                      {item.calories}<span className="ml-2 text-base font-medium text-[#60765D]">kcal</span>
                    </p>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-4">
                    {[
                      ["Protein", item.protein],
                      ["Carbohydrates", item.carbs],
                      ["Total fat", item.fat],
                      ["Fibre", item.fiber],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-xs text-[#71815E]">{label}</p>
                        <p className="mt-1 font-display text-xl font-semibold">{value}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-6 text-[9px] uppercase tracking-widest text-[#71815E]">
                    Sample reference data · Not a live food scan
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="how-it-works" className="scroll-mt-10 py-20 sm:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
            <SectionLabel>A MORE MINDFUL ROUTINE</SectionLabel>
            <h2 className="mt-6 max-w-2xl font-display text-4xl font-semibold leading-tight tracking-[-.045em] sm:text-6xl">
              From what's on your plate to what you understand.
            </h2>

            <div className="mt-16 grid gap-0 border-y border-[#234B37]/20 md:grid-cols-3 md:divide-x md:divide-[#234B37]/20">
              <article className="py-9 md:pr-8">
                <span className="font-display text-sm italic text-[#A06D2D]">01 / Discover</span>
                <div className="my-7 flex h-16 w-16 items-center justify-center rounded-full border border-[#234B37]/25">
                  <Camera size={27} />
                </div>
                <h3 className="font-display text-2xl font-semibold">Scan your food</h3>
                <p className="mt-3 max-w-xs text-sm leading-7 text-[#60765D]">
                  Use AI-assisted food scanning to explore possible food matches and estimated nutrition.
                </p>
              </article>
              <article className="border-t border-[#234B37]/20 py-9 md:border-t-0 md:px-8">
                <span className="font-display text-sm italic text-[#A06D2D]">02 / Understand</span>
                <div className="my-7 flex h-16 w-16 items-center justify-center rounded-full border border-[#234B37]/25">
                  <BookOpen size={27} />
                </div>
                <h3 className="font-display text-2xl font-semibold">Explore nutrition</h3>
                <p className="mt-3 max-w-xs text-sm leading-7 text-[#60765D]">
                  Review food information, serving sizes, calories and macronutrients before logging meals.
                </p>
              </article>
              <article className="border-t border-[#234B37]/20 py-9 md:border-t-0 md:pl-8">
                <span className="font-display text-sm italic text-[#A06D2D]">03 / Reflect</span>
                <div className="my-7 flex h-16 w-16 items-center justify-center rounded-full border border-[#234B37]/25">
                  <Leaf size={27} />
                </div>
                <h3 className="font-display text-2xl font-semibold">Track your progress</h3>
                <p className="mt-3 max-w-xs text-sm leading-7 text-[#60765D]">
                  Build a record of meals, nutrition, water intake and weight over time.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Feature editorial */}
        <section id="features" className="scroll-mt-10 bg-[#234B37] py-20 text-[#F4EEDC] sm:py-28">
          <div className="mx-auto grid max-w-[1440px] gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:items-center lg:px-14">
            <div>
              <SectionLabel>TOOLS FOR YOUR EVERYDAY TABLE</SectionLabel>
              <h2 className="mt-7 max-w-xl font-display text-4xl font-semibold leading-tight tracking-[-.05em] sm:text-6xl">
                A little more clarity. Every day.
              </h2>
              <p className="mt-6 max-w-lg text-base leading-8 text-[#E0E6D8]">
                Keep your food information, meal history and personal
                progress in one connected space.
              </p>
              <Link to="/register" className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#F4EEDC] px-7 py-4 text-sm font-semibold text-[#234B37] transition hover:-translate-y-1 hover:bg-white">
                Get started <ArrowRight size={17} />
              </Link>
            </div>

            <div className="grid gap-0 border-t border-[#F4EEDC]/25">
              {[
                [Camera, "AI food scanner", "Explore food from an image with AI-assisted recognition."],
                [BookOpen, "Food diary", "Record meals and review daily nutrition totals."],
                [Sparkles, "Nutrition assistant", "Ask questions and explore food-related information."],
                [Check, "Progress tracking", "Keep track of water, weight and your personal goals."],
              ].map(([Icon, title, description]) => (
                <div key={title} className="flex gap-5 border-b border-[#F4EEDC]/25 py-6">
                  <Icon className="mt-1 h-5 w-5 shrink-0 text-[#D9B46A]" />
                  <div>
                    <h3 className="font-display text-xl font-semibold">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#D4DFD0]">{description}</p>
                  </div>
                  <ArrowRight className="ml-auto mt-2 h-4 w-4 shrink-0 text-[#D9B46A]" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="px-5 py-24 text-center sm:py-32">
          <div className="mx-auto max-w-3xl">
            <p className="font-display text-sm italic text-[#A06D2D]">A more thoughtful relationship with food starts here.</p>
            <h2 className="mt-5 font-display text-4xl font-semibold leading-tight tracking-[-.05em] sm:text-6xl">
              Make every meal part of your story.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#60765D]">
              Start exploring your food, nutrition and everyday progress with BiteWise.
            </p>
            <Link to="/register" className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#234B37] px-8 py-4 text-sm font-semibold text-[#F4EEDC] transition hover:bg-[#345E43]">
              Create your free account <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#234B37]/20 bg-[#E9E5D3]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-14">
          <Logo size={34} />
          <p className="text-xs text-[#60765D]">Understand your food. Track your journey.</p>
          <div className="flex gap-5 text-xs font-semibold">
            <Link to="/login" className="hover:text-[#A06D2D]">Log in</Link>
            <Link to="/register" className="hover:text-[#A06D2D]">Create account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
