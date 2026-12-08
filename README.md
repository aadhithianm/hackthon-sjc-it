# BloodBridge — Emergency Blood Coordination Platform

> **CODEVERSE '26 Hackathon** · Theme: *"Beyond Information"* — turning blood-type and location data into immediate, verified life-saving action across Tiruchirappalli.

[![Deploy BloodBridge to GitHub Pages](https://github.com/aadhithianm/hackthon-sjc-it/actions/workflows/deploy.yml/badge.svg)](https://github.com/aadhithianm/hackthon-sjc-it/actions/workflows/deploy.yml)

---

## Problem

During medical emergencies in cities like **Tiruchirappalli**, families rely on fragmented WhatsApp forwards and outdated blood bank spreadsheets. Even when willing donors exist nearby, requesters face three delays:
1. Unclear ABO/Rh compatibility and donor **90-day post-donation eligibility**.
2. Repeated calls to donors who are too far away or recently donated.
3. No single coordinating view of unmatched critical requests or contact handoff once a donor commits.

## Solution

**BloodBridge** converts request details into ranked, actionable outreach:
- **Ward Board Interface (v2)**: Hospital departure-board layout built with ruled rows, tabular `Spline Sans Mono` blood-group monograms, `Anek Latin` + `Anek Tamil` typography, and a single signal accent (`#C62E14`).
- **Ranked Donor Matching (`create_blood_request_and_match`)**: Automatically scores available, 90-day-eligible donors by ABO/Rh compatibility (`exact`, `priority`, `compatible`) and Haversine distance inside PostgreSQL.
- **One-Tap Commitment (`accept_blood_request`)**: Atomic transaction locks an urgent request to the first compatible winner and logs a scheduled `donations` row.
- **Privacy-First Contact Handoff (`get_matched_contact`)**: Donor phone numbers are never publicly exposed in `profiles`; phone contact unlocks strictly for the matched pair (or coordinator) after acceptance.
- **Live Tiruchirappalli Network Map (`NetworkMap`)**: Lazy-loaded Three.js orthographic map (with static SVG fallback on mobile `<= 768px` and `prefers-reduced-motion`) showing anonymized hospital/donor nodes and real-time match vectors.
- **Live Triage & Bilingual UI**: Real-time Supabase Realtime updates (with 30s polling fallback), coordinator master–detail triage desk, and full **English / Tamil (`en` / `ta`)** switching across every screen.

---

## Tech Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router (`HashRouter`), React Hook Form + Zod, `class-variance-authority` (`cva`) + `tailwind-merge`, Three.js, Lucide Icons, Sonner
- **Typography & Tokens:** `Anek Latin` + `Anek Tamil` (display/body), `Spline Sans Mono` (tabular metrics), CSS custom properties in [src/styles/tokens.css](src/styles/tokens.css) & [tailwind.config.js](tailwind.config.js)
- **Backend / Database:** Supabase (`@supabase/supabase-js`)
  - PostgreSQL schema, triggers, Row Level Security (RLS), `public_landing_nodes` view, and `SECURITY DEFINER` RPCs ([supabase/schema.sql](supabase/schema.sql))
  - Supabase Auth (email/password)
  - Supabase Realtime (`notifications` and `blood_requests` publications) + 30s polling fallback
- **Testing & CI/CD:** Vitest, React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), ESLint 9, GitHub Actions → GitHub Pages
- **Localization:** English (`en`) and Tamil (`ta`) UI toggle ([src/i18n/en.json](src/i18n/en.json), [src/i18n/ta.json](src/i18n/ta.json))

---

## Project Architecture

### System Overview

```text
React 19 + Vite 7 SPA (GitHub Pages, HashRouter)
   │
   ├── Contexts: AuthContext · NotificationContext · LanguageContext · ThemeContext
   ├── UI Layer: Ward Board primitives (Button, Badge, Row, Field, Segmented, Banner, Stat, Empty, Skeleton)
   ├── Visuals:  NetworkMap (lazy Three.js WebGL scene / NetworkMapStatic SVG fallback)
   ├── Services: src/services/* (only layer allowed to import src/lib/supabase.js)
   │
   ▼ HTTPS / WSS (anon key only — zero service_role in browser)
Supabase Platform
   ├── Auth (email/password; handle_new_user clamps self-signup to requester/donor)
   ├── Anonymized Public View: public_landing_nodes (1 km rounded coords, max 60 rows, zero PII)
   ├── Row Level Security on profiles, blood_requests, request_matches, donations, notifications
   ├── SECURITY DEFINER RPCs:
   │     ├── get_public_ward_board         (anon-safe latest 6 active requests for Landing)
   │     ├── get_eligible_donor_preview    (aggregate donor counts by 0-5 / 5-10 / 10-25 km bands)
   │     ├── create_blood_request_and_match(compatibility rank + SQL Haversine + 90-day check + rate limit)
   │     ├── accept_blood_request          (atomic single-winner lock + 5/15m rate limit)
   │     ├── coordinator_assign_donor      (coordinator manual match assignment)
   │     ├── transition_request_status     (open -> matched -> in_progress -> fulfilled/cancelled)
   │     ├── get_matched_contact           (phone reveal strictly for matched pair / coordinator)
   │     └── get_donor_feed / get_request_matches / get_coordinator_metrics / expire_stale_requests
   └── Realtime Publications (notifications, blood_requests)
```

### Repository Structure

```text
hackathon-blood-donor/
├── .github/workflows/deploy.yml          # Lint -> Vitest -> Build -> GitHub Pages deploy
├── docs/screenshots/                     # Desktop (1280px), tablet (768px), mobile (360px) captures
├── supabase/
│   ├── schema.sql                        # Tables, triggers, RLS policies, and SECURITY DEFINER RPCs
│   ├── seed.sql                          # 22 Tiruchirappalli demo accounts, 10 requests, matches & donations
│   ├── migrations/
│   │   └── 20261208_public_landing_nodes.sql # Anonymized public view for Landing NetworkMap
│   └── tests/rls_policies.sql            # PostgreSQL RLS & RPC verification suite (TEST 1–14)
├── src/
│   ├── styles/tokens.css                 # Ward Board CSS variables (light & dark)
│   ├── components/
│   │   ├── ui/                           # Button, Badge, Row, Field, Segmented, Banner, Stat, Empty, Skeleton, ConfirmModal
│   │   ├── layout/                       # Top bar Header, mobile BottomNav, DashboardLayout
│   │   ├── notifications/                # UrgentNotificationBanner (full-width role="alert" banner)
│   │   ├── auth/                         # AuthShell, ProtectedRoute
│   │   ├── NetworkMap.jsx                # Lazy-loaded Three.js Trichy map + visibility/resize observers
│   │   └── NetworkMapStatic.jsx          # Zero-JS/mobile/reduced-motion SVG fallback
│   ├── context/                          # AuthContext, NotificationContext, LanguageContext, ThemeContext
│   ├── i18n/                             # en.json, ta.json, translations.js
│   ├── lib/                              # supabase.js, project.js, landingNodes.js, networkScene.js, buttonStyles.js, fieldStyles.js
│   ├── pages/                            # Landing, Login, Register, ForgotPassword, Profile, CreateRequest, RequesterDashboard, DonorDashboard, DonorRequests, CoordinatorDashboard
│   ├── services/                         # authService, requestService, coordinatorService, profileService, donationService, notificationService
│   ├── utils/                            # trichyLocations.js, validations.js, dateUtils.js, roleHome.js
│   └── __tests__/                        # Vitest + RTL unit, service, primitive, contrast, and map tests
├── DESIGN_DECISIONS.md                   # Phase 4 (v2) Ward Board design specification
├── tailwind.config.js                    # Tailwind mirror of Ward Board design tokens
└── vite.config.js                        # Vite 7 + @tailwindcss/vite + polling watch
```

### Database Schema & Security Model

| Table / View | Purpose | RLS / Access Rule |
|---|---|---|
| `profiles` | User profile, role, blood group, 10-digit phone, Trichy coordinates, `last_donation_date` | Self or coordinator `SELECT`; self `UPDATE` with trigger blocking privilege escalation (`role`, `account_status`, `total_donations`) |
| `blood_requests` | Blood group, units, urgency, compatibility mode, hospital, coordinates, status, `expires_at` | Scoped `SELECT` (owner, matched donor, coordinator, or active compatible donors); mutations only via RPCs |
| `request_matches` | Ranked donor shortlist (`compatibility_rank`, `distance_km`, `match_score`, `response`) | Visible to matched donor, request owner, or coordinator |
| `donations` | Scheduled / in-progress / completed donation ledger | Visible only to donor, requester, or coordinator |
| `notifications` | Real-time urgent alerts and status updates | Recipient-only `SELECT` and read-state `UPDATE` |
| `public_landing_nodes` | Anonymized hospital & donor coordinates rounded to 2 decimals (~1 km, max 60 rows) | Read-only `anon, authenticated` (zero IDs, names, phones, or addresses) |

---

## Live Link & Deployment

- **Live Deployment:** `https://aadhithianm.github.io/hackthon-sjc-it/` (served via `.github/workflows/deploy.yml`).
- **CI/CD Pipeline ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)):**
  1. Checks out `main` and installs dependencies (`npm ci`).
  2. Runs `npm run lint` and `npm test` (deployment fails immediately if lint or tests fail).
  3. Builds `dist/` with `VITE_BASE_PATH="/${{ github.event.repository.name }}/"`.
  4. Uploads the Pages artifact and deploys to GitHub Pages.
- **Required GitHub Repository Secrets / Variables:**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

---

## Getting Started

### Prerequisites

- Node.js (v20+ or v22+ recommended) and npm
- A Supabase project

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your Supabase project **anon/publishable** credentials (never commit `.env` or a `service_role` key):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

| Variable | Required | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Supabase project REST/Realtime URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase public anonymous key (RLS enforced) |
| `VITE_BASE_PATH` | Optional | Asset base path (defaults to `/hackathon-blood-donor/`) |

### 3. Set Up Supabase Database (SQL Editor)

Open **Supabase Dashboard → SQL Editor** and run in order:

1. **Schema, RLS & RPCs:** [supabase/schema.sql](supabase/schema.sql)
2. **Public Map View Migration:** [supabase/migrations/20261208_public_landing_nodes.sql](supabase/migrations/20261208_public_landing_nodes.sql)
3. **Tiruchirappalli Seed Data (optional demo data):** [supabase/seed.sql](supabase/seed.sql) *after* `schema.sql` completes.
   - If the SQL Editor reports `function gen_salt(unknown) does not exist`, replace `crypt(..., gen_salt('bf'))` with `extensions.crypt(..., extensions.gen_salt('bf'))` in `seed.sql`.
   - Do **not** run `supabase/tests/rls_policies.sql` permanently on production; it is a standalone RLS verification suite.

### 4. Run Locally

```bash
npm run dev
```

On Windows PowerShell:

```powershell
npm.cmd run dev
```

Open `http://localhost:5173/hackathon-blood-donor/`.

> **Note:** `vite.config.js` keeps `server.watch.usePolling: true` so HMR works reliably on Windows mounted/network drives.

---

## Testing & Verification Commands

| Command | Description |
|---|---|
| `npm test` | Run Vitest + React Testing Library unit, service, primitive, contrast, and map tests |
| `npm run lint` | Run ESLint across `src/` and configuration files |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `supabase/tests/rls_policies.sql` | PostgreSQL RLS policy & RPC validation tests (`TEST 1`–`TEST 14`) |

---

## Demo Accounts & Seed Data (`supabase/seed.sql`)

The seed script provisions **3 requesters**, **1 coordinator**, **18 donors** (covering all 8 ABO/Rh blood groups, 2 donors in 90-day cooldown, and 2 paused donors), and **10 Tiruchirappalli blood requests** across `open`, `matched`, `in_progress`, `fulfilled`, and pending-expiry states.

All seeded Tiruchirappalli demo accounts use the password `BloodBridge@2026`:

| Role | Email | Location / Details |
|---|---|---|
| Requester | `requester@bloodbridge.in` | Karthik Subramanian — Thillai Nagar, Tiruchirappalli |
| Donor | `donor@bloodbridge.in` | Kavitha Sundaram — `O+`, Srirangam (eligible) |
| Coordinator | `coordinator@bloodbridge.in` | Dr. Aravindhan Natarajan — MGMGH Blood Bank, Puthur |

---

## Frontend Routes

Routing uses `HashRouter` (`/#/...`) for static GitHub Pages compatibility:

| Route | Access | Description |
|---|---|---|
| `/` | Public | Ward Board landing (`EN` / `தமிழ்` toggle, live 6-row Supabase ward board, Trichy network map) |
| `/login` | Public | Email/password login + demo credential rows |
| `/register` | Public | Requester or donor self-registration (`coordinator` blocked) |
| `/forgot-password` | Public | Password reset request & recovery flow |
| `/request` | `requester`, `coordinator` | Single-page dispatch form + sticky live distance-band match preview |
| `/donor` | `donor` | Donor availability switch, near-you request rows (inline contact & directions), 2-col history |
| `/donor/requests` | `donor` | Ranked donor feed with `Accept` / `Decline` & underline filters |
| `/donor/profile` | `donor` | Profile, blood group, Tiruchirappalli area & 90-day recovery gap |
| `/requester` | `requester` | Request status rows, inline ranked donors, unlocked donor contact |
| `/requester/create` | `requester` | Alias for `/request` |
| `/requester/profile` | `requester` | Requester profile settings |
| `/coordinator` | `coordinator` | Master–detail triage desk (4-col queue + 8-col timeline & ranked donor assign) |
| `/coordinator/create` | `coordinator` | Alias for `/request` |
| `/coordinator/profile` | `coordinator` | Coordinator profile settings |

---

## Tiruchirappalli Network Map (Landing Page)

The landing page includes a flat, top-down equirectangular map of Tiruchirappalli rendered with Three.js (`OrthographicCamera`, lazy-loaded after first paint on capable desktops; static SVG fallback on mobile `<= 768px`, `prefers-reduced-motion`, or `?static=1`). Ink squares mark hospital dispatch points and grey squares mark donors (full opacity when eligible/available, 40% when paused); when a new request arrives over Supabase Realtime, lines grow to the nearest compatible donors and highlight the closest match in signal red. To protect privacy for unauthenticated visitors, the map reads only the `public_landing_nodes` view—which strips all IDs, names, phones, and addresses, rounds coordinates to 2 decimal places (~1 km), and caps output at 60 rows (with an offline Tiruchirappalli seed fallback).

---

## Screenshots

| View | Preview |
|---|---|
| Landing Page — Desktop (`1280x800`) | [landing-desktop-1280.png](docs/screenshots/landing-desktop-1280.png) |
| Landing Page — Tablet (`768x1024`) | [landing-tablet-768.png](docs/screenshots/landing-tablet-768.png) |
| Landing Page — Mobile (`360x800`) | [landing-mobile-360.png](docs/screenshots/landing-mobile-360.png) |

---

## Team Contributions

> Update with CODEVERSE '26 team member names prior to final submission:

| Member | Role & Contributions |
|---|---|
| *Team Member 1* | Supabase PostgreSQL schema, Haversine + ABO/Rh matching RPCs, `public_landing_nodes` view, RLS policies & SQL tests |
| *Team Member 2* | Service layer (`src/services/*`), Auth/Notification contexts, React Router & Realtime sync |
| *Team Member 3* | Ward Board v2 UI system (`EN`/`TA` bilingual parity, AA contrast, Three.js + SVG network map, 360px mobile layout), Vitest + GitHub Actions CI/CD |

---

## Future Work (Deferred Beyond MVP)

The following modules were scoped out of the hackathon MVP and documented for post-event iterations:
- `verification_documents` table, Supabase Storage bucket, and signed-URL medical license verification
- Administrative CRUD dashboards (`UserManagement`, `HospitalApprovals`, `ReportsAnalytics`, `SystemSettings`)
- Automated `pg_cron` scheduled expiry job (currently replaced by query expiry filters + coordinator-triggered `expire_stale_requests()`)
- Donor reliability scoring & post-donation feedback UI (the `donations` table is already provisioned in `schema.sql`)
