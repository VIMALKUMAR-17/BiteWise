---
name: BiteWise
description: "Snap • Track • Thrive — Calm, grounded nutrition tracking and AI meal scanning."
colors:
  deep-forest: "#123D2B"
  botanical-green: "#28734B"
  forest-ink: "#1A4733"
  warm-parchment: "#F5F1E7"
  pure-white: "#FFFFFF"
  muted-sage: "#DDE6D9"
  harvest-amber: "#D99A35"
  amber-ink: "#916117"
  sage-ink: "#3A5E4B"
typography:
  display:
    fontFamily: "\"Bricolage Grotesque\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 0.94
    letterSpacing: "-0.065em"
  headline:
    fontFamily: "\"Bricolage Grotesque\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "\"Bricolage Grotesque\", ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  body:
    fontFamily: "\"Figtree\", ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "\"Figtree\", ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0.025em"
rounded:
  focus: "6px"
  input: "12px"
  card: "16px"
  panel: "24px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.deep-forest}"
    textColor: "{colors.pure-white}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.botanical-green}"
    textColor: "{colors.pure-white}"
  button-secondary:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.deep-forest}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
    height: "44px"
  button-hero:
    backgroundColor: "{colors.warm-parchment}"
    textColor: "{colors.deep-forest}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
    height: "44px"
  button-danger:
    backgroundColor: "#B91C1C"
    textColor: "{colors.pure-white}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
    height: "44px"
  input-default:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.deep-forest}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "10px 14px"
  card-surface:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.forest-ink}"
    rounded: "{rounded.panel}"
    padding: "24px"
  hero-panel:
    backgroundColor: "{colors.deep-forest}"
    textColor: "{colors.warm-parchment}"
    rounded: "{rounded.panel}"
    padding: "32px"
---

# Design System: BiteWise

## Overview

**Creative North Star: "Botanical Premium"**

BiteWise pairs editorial food photography and warm parchment paper (`#F5F1E7`) with modern SaaS clarity, deep forest structure (`#123D2B`), botanical green progress fills (`#28734B`), and muted sage dividers (`#DDE6D9`). Rather than feeling like a sterile clinical chart or generic dark-mode dashboard, every surface balances generous whitespace, pure white cards (`#FFFFFF`), expressive *Bricolage Grotesque* typography, and tabular *Figtree* metrics so logging a meal quickly on mobile feels as composed as reviewing weekly trends on desktop.

**Key Characteristics:**
- Warm parchment canvas (`#F5F1E7`) paired with high-contrast deep forest ink (`#123D2B` / `#1A4733`).
- Expressive display headlines (*Bricolage Grotesque* 500–800) balanced by clean, scannable UI prose and tabular figures (*Figtree* 400–700).
- Editorial food photography (`/images/hero-meal.jpg`, `/images/scanner-plate.jpg`, meal-type thumbnails) framed inside clean rounded cards (`rounded-3xl`) and subtle sage borders (`#DDE6D9`).
- Shared Botanical Premium primitives (`PageHeader`, `SurfaceCard`, `HeroCard`, `MetricTile`, `Button`, `Field`, `Alert`) and accessible `44px` minimum touch targets.
- Restraint in motion: subtle active states and loading spinners that respect `prefers-reduced-motion`.

## Colors

A grounded botanical palette built around warm parchment neutrals, deep forest anchors, botanical green progress fills, muted sage structural borders, and restrained harvest amber accents.

### Primary
- **Deep Forest Green** (`#123D2B`): Headlines, primary filled buttons, active navigation pills, command hero panels (Dashboard calorie summary, Landing preview band, Auth showcase), and text selection fill.
- **Botanical Green** (`#28734B`): Primary brand mark background, progress bars (`MacroBar`, weight progress), chart bars within target, hover states, and eyebrow accents.

### Secondary & Supporting Ink
- **Restrained Harvest Amber** (`#D99A35`) & **Amber Ink** (`#916117`): Over-target indicators (`CalorieRing`, `MacroBar`, `WeeklyChart` threshold bars), warning highlights, and global `:focus-visible` focus outline.
- **Forest Ink** (`#1A4733`) & **Sage Ink** (`#3A5E4B`): Body prose and accessible secondary/muted labels meeting WCAG 2.1 AA contrast (`>= 4.5:1`).

### Neutral
- **Warm Parchment** (`#F5F1E7`): Primary canvas ground across public and authenticated pages, text on dark forest panels, and inset summary wells.
- **Pure White** (`#FFFFFF`): Elevated card containers (`SurfaceCard`), form inputs, desktop sidebar, and mobile navigation chrome.
- **Muted Sage** (`#DDE6D9`): Card borders, structural dividers, chart gridlines, tooltip outlines, and subtle tint fills.

### Named Rules
**The Earned Amber Rule.** Reserve Harvest Amber (`#D99A35` / `#916117`) for focus rings (`:focus-visible`), gentle over-target thresholds (calorie ring, carbs/fat bars, weekly target line), and cautionary warnings—never as decorative filler or punitive red alarmism.
**The Calm Canvas Rule.** Keep app pages grounded on Warm Parchment (`#F5F1E7`) with Pure White (`#FFFFFF`) cards framed by Muted Sage (`#DDE6D9`) so data charts and food photography stand out cleanly; reserve dark Deep Forest (`#123D2B`) blocks for command-center hero moments.

## Typography

**Display / Body Fonts:** *Bricolage Grotesque* (600, 700) provides warm, distinctive character for page titles, calorie readouts, and editorial headlines; *Figtree* (400, 500, 600, 700) handles body copy, form labels, controls, and dense nutrition tables with crisp legibility.

### Hierarchy
- **Display** (600 weight, fluid `3rem`–`5.8rem`, `0.94` line-height, `-0.065em` tracking): Reserved for the public landing hero headline.
- **Headline** (700 weight, `1.875rem` / `2.25rem` desktop, `1.2` line-height, `-0.025em` tracking): Application page titles (`Dashboard`, `AI food scanner`, `AI nutrition assistant`, `Onboarding` steps) and `CalorieRing` / `WeightCard` primary numbers.
- **Title** (600 weight, `1.25rem`, `1.35` line-height, `-0.015em` tracking): Card section headings (`Nutrients today`, `Last 7 days`, `Recent meals`, `Your daily targets`).
- **Body** (400–500 weight, `1rem` inputs / `0.875rem` dense UI, `1.5`–`1.6` line-height): Form controls, diary entries, assistant chat bubbles, and guidance copy.
- **Label** (600–700 weight, `0.75rem`, `1.33` line-height, uppercase `0.18em`–`0.22em` tracking on eyebrows or `0.025em` on tabs): Eyebrow tags, mobile bottom tab captions, and chart axis ticks.

### Named Rules
**The Tabular Figure Rule.** Apply `tabular-nums` to every calorie count, gram total, water volume, weight readout, and time stamp so figures align vertically across cards and never jitter during updates.

## Layout

BiteWise uses a responsive dual-navigation shell (`AppLayout`) on protected routes and an expansive editorial grid on public routes:

- **Application Shell (`AppLayout`):** On desktop (`lg: >= 1024px`), a sticky `16rem` (`256px`) left sidebar pairs with a centered `max-w-5xl` (`1024px`) main workspace padded at `40px` (`lg:px-10 lg:py-10`). On phones and tablets (`< 1024px`), a sticky top bar and fixed bottom tab bar (`Dashboard`, `Scanner`, `Diary`, `Chat`, plus `More` drawer) keep primary actions within thumb reach, with `pb-28` (`112px`) main clearance above safe-area insets.
- **Asymmetric Workspace Grids:** Dashboard and Scanner use weighted two-column splits on desktop (`3fr / 2fr` for Nutrients vs. Weight on Dashboard; `1.05fr / 0.95fr` for Meal Photo vs. Scan Results on Scanner; `260px / 1fr` for Chat History vs. Active Thread on Assistant).
- **Editorial Landing Grid (`LandingPage`):** `max-w-[1440px]` container with generous horizontal padding (`20px` mobile, `32px` at `640px`, `56px` at `1024px`) and vertical section breathing room (`80px`–`128px`).
- **Spacing Rhythm:** `8px` (`sm`) tight gaps, `16px` (`md`) form and card internals, `24px` (`lg`) card padding and grid gutters, `32px` (`xl`) vertical section breaks.

## Elevation & Depth

BiteWise uses **tactile paper layering** rather than heavy drop-shadow depth. Light Crisp Surface (`#FFFFFF`) cards sit on Warm Ivory (`#FAFAF5`) separated by `1px` translucent forest borders (`rgba(20, 83, 45, 0.15)`) and subtle ambient lift.

**Shadow Vocabulary:**
- **Ambient Card (`shadow-sm`):** `0 1px 2px 0 rgba(0, 0, 0, 0.05)` paired with `1px` border (`rgba(20, 83, 45, 0.15)`) or ring (`ring-1 ring-forest/10`) for all standard dashboard, scanner, and diary cards.
- **Floating Drawer (`shadow-lg`):** `0 10px 15px -3px rgba(0, 0, 0, 0.10), 0 4px 6px -4px rgba(0, 0, 0, 0.10)` for the mobile `More` navigation popover and mobile landing menu, backed by a translucent `bg-deep/15` scrim.
- **Specimen Lift (`LandingPage` hero frame):** `0 24px 65px rgba(35, 75, 55, 0.10)` with a subtle `1deg` tilt on the featured botanical specimen card.

### Named Rules
**The Ink-over-Shadow Rule.** Establish hierarchy primarily through contrast shifts (Warm Ivory canvas -> Crisp Surface card -> Deep Evergreen hero panel) and `1px` borders before reaching for heavier shadows.

## Shapes

A clear radius ladder separates focus outlines, interactive fields, content cards, and pill actions:

- **Focus Ring (`6px`):** Global `:focus-visible` `3px` Harvest Amber (`#F59E0B`) outline with `2px` offset.
- **Interactive Controls (`12px` / `rounded-xl`):** Text inputs, select menus, alerts, sidebar/tab links, and image action buttons.
- **Content Cards (`16px` / `rounded-2xl`):** Standard dashboard sections, weight cards, diary items, chat message bubbles, and mobile drawer popover.
- **Hero & Workspace Panels (`24px` / `rounded-3xl`):** Dashboard Today calorie summary, Scanner photo/results containers, and Assistant sidebar/chat shell.
- **Pill CTAs & Tracks (`9999px` / `rounded-full`):** All `Button` variants, landing CTAs, progress bar tracks (`MacroBar`), and match-confidence chips.
- **Editorial Specimen Frames (`0px`):** Public `LandingPage` atlas panels and specimen tables intentionally use crisp square borders (`border-[#234B37]/20`) to reinforce the printed field-journal aesthetic.

## Components

### Buttons (`Button.jsx`)
Pill-shaped action triggers built for fast, confident confirmation across desktop and touch devices.
- **Shape & Sizing:** Full pill (`rounded-full`), `sm` (`36px` min height, `8px 14px` padding, `12px` text) and `md` (`42px` min height, `10px 20px` padding, `14px` text), `600` weight, `8px` icon gap.
- **Variants:** `primary` (`#064E3B` fill, white text -> `#14532D` hover), `secondary` (`#FFFFFF` fill, `#064E3B` text, `1px` forest ring -> `5%` forest hover), `outline` (transparent, `1px` forest ring), `subtle` (`10%` forest tint), `danger` (`#B91C1C` fill, white text -> `#991B1B` hover), `hero` (`#FAFAF5` fill, `#064E3B` text for dark evergreen panels), `heroOutline` (`#FAFAF5` text & ring on dark panels).
- **States:** `disabled` or `loading` drops opacity to `60%`, swaps cursor to `not-allowed`, and displays a spinning `LoaderCircle` when `loading` is true.

### Inputs & Selectable Option Cards (`Field.jsx`, `OptionGroup.jsx`)
Clean white fields with generous `16px` (`text-base`) input text to prevent mobile Safari auto-zoom and clear error feedback.
- **Text & Password Inputs:** `12px` radius (`rounded-xl`), `#FFFFFF` fill, `1px` border (`rgba(20, 83, 45, 0.25)`), `10px 14px` padding (`pr-14` when right-hand unit or password-toggle adornment is present). Focus shifts border to `#064E3B`; errors shift border and message text to `#B91C1C` (`text-red-700`) with `aria-invalid="true"`.
- **OptionGroup Radio Cards:** Native `sr-only` radio inputs rendered as `12px`-radius cards (`px-4 py-3`). Checked state applies `#064E3B` border, `5%` deep tint, and `2px` `#064E3B` ring; keyboard focus surfaces the global `#F59E0B` outline.

### Alerts (`Alert.jsx`)
Non-intrusive inline banners with semantic icon, ARIA role, and `12px` radius (`px-4 py-3`, `14px` text, `1px` inner ring).
- **Kinds:** `error` (`bg-red-50`, `text-red-900`, `role="alert"`), `warning` (`bg-amber-50`, `text-amber-950`, `role="note"`), `success` (`bg-emerald-50`, `text-deep`, `role="status"`), `info` (`bg-ivory`, `text-deep`, `role="status"`).

### Nutrition Data Primitives (`CalorieRing.jsx`, `MacroBar.jsx`, `WeeklyChart.jsx`, `WeightCard.jsx`)
Calm, high-contrast progress readouts with redundant non-color wording and screen-reader tables.
- **CalorieRing:** `220px` SVG ring (`16px` stroke, rounded caps) over `#064E3B` panel. Track uses `rgba(250, 250, 245, 0.16)`; fill uses `#FAFAF5` while within target and shifts to `#F59E0B` when over target, with centered `tabular-nums` kcal readout and explicit `"kcal left"` / `"kcal over target"` label.
- **MacroBar:** Full-pill `10px`-tall (`h-2.5`) track (`rgba(20, 83, 45, 0.15)`), filled with `#16A34A` by default or `#F59E0B` when exceeded unless `overIsFine` is set (Protein, Fiber, Water stay `#16A34A`).

### Navigation Shell (`AppLayout.jsx`)
Dual-breakpoint navigation prioritizing immediate mobile reachability.
- **Desktop Sidebar:** `256px` wide, `rgba(255, 255, 255, 0.75)` fill, `1px` right border. Active route uses `#064E3B` pill (`rounded-xl`, `min-h-[42px]`) with white text; inactive uses `10%` forest tint on hover.
- **Mobile Tab Bar & More Drawer:** Fixed bottom bar (`44px` minimum touch targets, `bg-white/95`, `backdrop-blur-sm`) surfacing `Home`, `Scanner`, `Diary`, `Chat`, and `More`. Opening `More` reveals a `240px` floating `16px`-radius drawer (`shadow-lg`) with Escape/outside-click dismissal and focus return.

### Signature Component: AI Food Scanner & Review (`ScannerPage.jsx`, `ScanReview.jsx`)
Two-column capture-and-review workflow enforcing human confirmation before logging.
- **Upload Well:** `24px`-radius white card enclosing a `16px`-radius `#FAFAF5` drop/tap zone with `2px` dashed `#16A34A` (`35%` opacity) border, accepting JPG/PNG/WEBP up to 8 MB, plus `44px`-tall remove/browse triggers.
- **Scan Results & Review:** Lists identified foods with `#16A34A` (`10%` tint) match-percentage pills, cautious gram-based portion estimates, amber caveats box (`bg-amber-50`), and mandatory non-diagnostic disclaimer before user-confirmed diary logging via `ScanReview`.

## Do's and Don'ts

### Do:
- **Do** use `@theme` color utilities (`bg-ivory`, `bg-deep`, `text-forest`, `text-deep`, `bg-brand`, `text-accent`) in app views instead of hardcoding arbitrary hex values.
- **Do** pair *Bricolage Grotesque* headings with *Figtree* body text and apply `tabular-nums` on every numeric metric, calorie total, weight, and timestamp.
- **Do** maintain at least `44px` × `44px` interactive touch targets on mobile navigation items, icon buttons, and scanner/assistant controls.
- **Do** preserve `aria-live`, `role="progressbar"`, hidden accessible data tables (as in `WeeklyChart`), and the `3px` `#F59E0B` `:focus-visible` outline.
- **Do** keep explicit non-medical disclaimers and user-confirmation steps visible on AI scanner results (`ScannerPage`) and daily calorie estimates (`TargetsPanel`).

### Don't:
- **Don't** introduce purple/indigo gradients, neon saturation, or heavy drop shadows that break the tactile botanical paper hierarchy.
- **Don't** use Harvest Amber (`#F59E0B`) or red (`#B91C1C`) punitively on routine meal logging; reserve amber for over-target indicators, warnings, and focus rings, and red strictly for validation/system errors and destructive actions.
- **Don't** auto-log AI scan detections without passing through the human-in-the-loop review step (`ScanReview`).
- **Don't** bypass `prefers-reduced-motion` safeguards or add continuous decorative animations beyond the `scan-sweep` logo state.
- **Don't** mix the Landing Page's square-edged `#F4EEDC` / `#234B37` editorial styling into authenticated app views without an explicit system unification.
