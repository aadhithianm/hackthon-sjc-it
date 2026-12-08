# Phase 4 (v2) — "Ward Board" Design Decisions (`DESIGN_DECISIONS.md`)

Supersedes v1 clinical-card layout. Built with `unslop`, `impeccable`, `web-design-guidelines`, and `cva` + `cn` composable primitives.

## 1. Visual Direction: Hospital Ward Board / Departure Board
- **Core Grammar**: Rows, not cards. Every list (live board, donor feed, coordinator queue, ranked donors) renders as a ruled row with a large `Spline Sans Mono` blood group monogram on the left (`28px`–`44px`), `1px` row dividers (`#D5D8D2`), and `2px` structural ink rules (`#0E1210`).
- **Hard Bans Enforced**:
  - Zero card grids, nested cards, `rounded-2xl`/`3xl`, drop shadows, gradients, blurs, glows, glassmorphism, pulsing rings, blob backgrounds, emojis, eyebrow kickers, icon-in-circle rows, or fabricated marketing stats.
  - Replaced `Inter` / `Bricolage` / `IBM Plex` with `Anek Latin` + `Anek Tamil` (matched proportions for `EN` / `தமிழ்` parity) and `Spline Sans Mono` (tabular-nums).

## 2. Token Architecture (`src/styles/tokens.css` & `tailwind.config.js`)
| Token | Value | Purpose |
|---|---|---|
| `--bg` | `#F1F2EE` | Cool bone canvas |
| `--surface` | `#FFFFFF` | Ruled tables, rows, and forms |
| `--ink` | `#0E1210` | Primary text, structural 2px rules, primary buttons |
| `--ink-2` | `#3B423E` | Secondary metadata and descriptions |
| `--ink-3` | `#555D58` | Muted text & input placeholders (`>= 4.5:1` contrast, `opacity: 1`) |
| `--rule` | `#D5D8D2` | `1px` row dividers |
| `--signal` | `#C62E14` | Single signal accent (urgent actions, critical markers, `:focus-visible`) |
| `--ok` | `#1C6B45` | Fulfilled / available |
| `--wait` | `#8A5A00` | Open / cooldown active |
| `--info` | `#1F4E9C` | Matched / en route |

- Radius is `2px` across buttons, inputs, badges, and segmented controls.
- Status is always paired with a square marker (`8x8px`) and text label, never color alone.

## 3. Navigation & Layout Shell
- **Top Bar (`Header.jsx`)**: Wordmark left, center-left route links with `2px` active underline, right `EN | தமிழ்` `Segmented` control, theme toggle, notifications popover, and sign out; anchored by a `2px` structural rule.
- **Mobile (`<= 768px`)**: Top bar collapses to wordmark + toggles; fixed `BottomNav` (`min-h-12`, max 4 items) sits at the bottom.
- **Urgent Alert (`UrgentNotificationBanner.jsx`)**: Full-width signal banner (`role="alert"`) directly below the top bar, dismissible, with one action. Modals are reserved strictly for destructive confirm (`ConfirmModal.jsx`).

## 4. Key Route Redesigns
- **Landing (`/`)**: 7-col asymmetric headline (`72px` desktop) + single primary CTA (`Request blood`) + text link (`I'm a donor →`) paired with a 5-col live Ward Board streaming latest 6 requests from Supabase (`get_public_ward_board` + Realtime) and a 3-step ruled horizontal strip (`01 Request` / `02 Match` / `03 Confirm`).
- **Dispatch Request (`/request`, `/requester/create`)**: 7-col single-page form with fixed mobile submit bar + 5-col sticky live match preview (`get_eligible_donor_preview`) showing eligible donor counts by distance band (`Within 5 km`, `5 to 10 km`, `10 to 25 km`).
- **Donor Board (`/donor`, `/donor/requests`)**: Large availability switch + next-eligible date in mono, ruled request rows (`Accept` / `Decline`) with inline expansion for unlocked contact & hospital directions, and a 2-col donation history table.
- **Coordinator Ward Desk (`/coordinator`)**: 4-col queue with underline status tabs + 8-col detail pane with status timeline, verified contact handoff, and ranked donor shortlist with `Assign top donor` (`coordinator_assign_donor`).
