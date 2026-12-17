# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Everyday meal loggers (primary):** People building more mindful eating habits who want fast, low-friction meal logging at the table—especially on mobile web via quick meal photos and familiar everyday foods (including Indian home and restaurant meals).
- **Fitness-focused trackers (primary):** People actively monitoring daily calories, macronutrients (protein, carbohydrates, fat, fiber), hydration, and weight trends against structured personal goals.
- Both user groups share a single connected workflow rather than separate modes.

## Product Purpose

BiteWise helps users understand what is on their plate, log meals with minimal friction, monitor daily nutrition, water intake, and weight progress, and ask goal-aware nutrition questions—while staying clearly framed as general wellness estimation rather than medical or clinical advice.

Success means a user can move smoothly from snapping or searching a meal, reviewing and adjusting estimated portions, logging to their daily diary, and seeing clear progress toward personal targets.

## Positioning

A photo-first AI meal scanner with mandatory human-in-the-loop portion review (`ScanReview`) before diary logging, paired with a personalized AI nutrition assistant grounded in the user's profile targets and recent food diary (with both Indian food and USDA nutrition context).

## Operating Context

- **Mobile-first mealtime capture:** On phones and tablets, a bottom navigation bar prioritizes Dashboard, AI Scanner, Food Diary, and AI Assistant for one-handed thumb reach, with Weight & Water, Analytics, and Profile in a More drawer.
- **Desktop review and analysis:** A sticky sidebar provides direct navigation across all core areas (Dashboard, AI Scanner, Food Diary, Analytics, Weight & Water, AI Assistant, Profile).
- **Onboarding ritual:** A 3-step onboarding flow collects age, gender, height, current/target weight, activity level, and fitness goal to calculate initial daily estimates.
- **Technical & regional context:** React 19 + Vite frontend (`frontend/`) paired with a Django REST Framework + PostgreSQL backend (`accounts`, `profiles`, `foods`, `meals`, `tracking`, `analytics`, `assistant`), JWT authentication, USDA nutrition data, Groq/Anthropic AI providers, and `Asia/Kolkata` as the default example timezone.

## Capabilities and Constraints

- **Confirmed capabilities:**
  - Account registration, login, JWT auth, and 3-step goal onboarding.
  - AI food image scanner supporting JPG, PNG, and WEBP uploads up to 8 MB, returning meal descriptions, matched items with confidence/caveats, and cautious gram-based portion estimates for user review before saving.
  - Food catalog search/filtering, quantity-based nutrition calculator, daily meal diary, weight and water tracking, nutrition analytics, and multi-turn AI assistant with conversation history.
  - Public landing page (`/`) and system status page (`/status`).
- **Durable constraints:**
  - Preserve explicit non-medical / non-diagnostic disclaimers on target estimates, AI scanner outputs, and assistant guidance.
  - Preserve the human-in-the-loop review step after scanning—never auto-log AI scan results without user confirmation.
  - Respect the 8 MB image upload cap and backend-only AI/nutrition API key boundary.
- **Open / undecided facts:**
  - Production hosting environment, public domain, and live launch rollout schedule are not yet finalized (currently a portfolio/prototype project).

## Brand Commitments

- **Product name:** BiteWise
- **Tagline:** "Snap • Track • Thrive"
- **Brand mark:** Plate, fork, leaf, and AI scanning frame (`frontend/src/components/Logo.jsx`, `frontend/public/favicon.svg`)
- **Voice:** Warm, clear, encouraging, transparent about AI uncertainty, and non-judgmental (no aggressive diet-culture pressure or clinical claims).

## Evidence on Hand

- Working frontend application in `frontend/` and Django REST API apps in the repository root (`README.md`, `frontend/src/App.jsx`).
- Verified domain copy and ingredient examples in `frontend/src/pages/LandingPage.jsx`.
- **Absences not to fabricate:** No live user testimonials, published clinical outcomes, active-user metrics, or press coverage exist. Do not invent social proof, benchmarks, or deployment claims.

## Product Principles

1. **Human-in-the-loop over blind automation:** AI proposes food matches and cautious portion sizes; the user always reviews, edits, and confirms before anything enters the diary.
2. **Transparency without clinical overreach:** Communicate nutrition estimates and caveats honestly while keeping non-medical, non-diagnostic boundaries clear.
3. **One shared workflow for casual and structured tracking:** Keep quick photo logging effortless while supporting detailed macro, hydration, weight, and trend analysis.
4. **Personal and cultural relevance:** Ground nutrition guidance and meal suggestions in the user's real profile targets, recent diary entries, and everyday foods (including Indian cuisine alongside USDA data).

## Accessibility & Inclusion

- Target **WCAG 2.1 AA** compliance across desktop and mobile web.
- Preserve accessible form semantics, live-region feedback (`aria-live`), keyboard focus management, comfortable touch targets, and `prefers-reduced-motion` support.
