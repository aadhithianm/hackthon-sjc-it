# Phase 4 — Design & UX Decisions (`DESIGN_DECISIONS.md`)

Guided by the installed `unslop`, `impeccable`, and `web-design-guidelines` skills, plus `21st.dev` / `shadcn` composable primitive patterns (`cva` + `cn`).

## 1. Visual Direction & Anti-Slop Rules
- **Character**: Urgent, clinical, civic — modeled after a hospital blood-bank dispatch ledger rather than a generic SaaS landing page.
- **What Was Removed**:
  - Dropped all purple/indigo dark-mode gradients, hero blurs/blobs, pulsing CSS rings, gradient text, emoji prefixes (`👋`, `🩸`, `📍`), eyebrow kickers above headings, and fabricated marketing numbers (`10,000+ Active Donors`, `5,000+ Lives Saved`).
  - Replaced `Inter` (`[overused-font]`) and warm cream `#FAF7F2` (`[cream-palette]` flagged by `impeccable detect`) with a deliberate clinical palette.

## 2. Color System (WCAG AA >= 4.5:1)
- **Canvas & Surfaces**: Clinical porcelain (`#F4F6F9`), crisp white cards (`#FFFFFF`), subtle inset (`#EAEEF4`), hairline borders (`#DDE3EC` / `#C2CBD9`).
- **Ink Hierarchy**: Primary `#111827`, Secondary `#374151`, Muted `#4B5563`.
- **Placeholders**: Explicitly set `#525B68` (`opacity: 1`) on `input::placeholder` and `textarea::placeholder` after `impeccable detect` flagged default browser `#8c8a89` at `3.4:1`; `#525B68` on `#FFFFFF` exceeds `6.5:1`.
- **Primary Accent**: Arterial crimson (`#A3122D` / hover `#860D23`) with soft highlight (`#FDF2F4`) and border (`#F2C0CA`).
- **Semantic Status Tokens**: Surgical teal for fulfilled/ready (`#0F766E` / `#F0FDFA`), amber for urgent/open (`#92400E` / `#FFFBEB`), cobalt for matched (`#1E40AF` / `#EFF6FF`).

## 3. Typography & Tamil Rendering
- **Display**: `Bricolage Grotesque` (weights 500, 600; `-0.025em` tracking on large display headings only; `text-wrap: balance`).
- **Body / UI**: `IBM Plex Sans` paired with `Noto Sans Tamil` (weights 400, 500, 600) loaded via `index.html` for crisp Tamil Unicode rendering (`தமிழ்`) across every route.
- **Tabular / Technical Data**: `IBM Plex Mono` (`font-variant-numeric: tabular-nums`) reserved strictly for blood groups, km distances, phone numbers, counts, and expiry countdowns.

## 4. Primitives & Layout Rhythm
- **Composable Primitives**: Built `src/components/ui/Button.jsx`, `Badge.jsx`, and `Card.jsx` using `class-variance-authority` (`cva`) and `cn()` (`clsx` + `tailwind-merge`), matching the verified `shadcn` / `21st.dev` primitive structure restyled to BloodBridge tokens.
- **Landing Hero**: Asymmetric split (`lg:grid-cols-12`) pairing a concise headline and two clear actions (`Dispatch a request`, `Sign in as donor`) with an authentic Tiruchirappalli live dispatch preview card.
- **Navigation & Mobile 360px**: Desktop collapsible `Sidebar` (`w-64` / `w-[72px]`) + sticky `Header` with `EN` / `தமிழ்` toggle & notification popover + mobile `BottomNav` (`min-h-11` touch targets). Added `grid-cols-1 min-w-0` on responsive grids after live `360x800` testing caught a 93px horizontal overflow in `Landing.jsx`.

## 5. Accessibility & Browser Surface Polish
- Custom `::selection`, `caret-color`, scrollbars, and `:focus-visible` `2px` crimson outline with `2px` offset.
- Explicit `htmlFor` + `id` bindings on all form fields, `role="alert"` on error banners, `role="dialog"` + `aria-modal="true"` on urgent alert modal, and `aria-label` on icon-only controls.
- Verified with `impeccable detect` at both `360x800` and `1280x800`: **0 anti-patterns, 0 advisories**.
