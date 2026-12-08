# Phase 0 — Complete Codebase & Architecture Analysis

> **Scope**: Read-only audit of the existing MERN repository (`BloodLink`) in `u:\hackathon-blood-donor` prior to rebuilding it as **BloodBridge** (CODEVERSE '26 hackathon: *"Beyond Information": turn information into meaningful action*) on **Supabase + Static React (Vite) + GitHub Pages**, with `requester` / `donor` / `coordinator` roles, English + Tamil localization, and Tiruchirappalli demo data.
>
> **Approved MVP Scope (135-minute hackathon window)**:
> - **BUILD (Core Loop)**: Supabase Auth (email + password), `profiles` (`requester` / `donor` / `coordinator`, clamped by trigger), `create_blood_request_and_match` RPC (compatibility rank, SQL Haversine distance, 90-day gap, rate limit), `accept_blood_request` RPC (atomic, one winner), `transition_request_status` RPC (valid transitions only), `get_matched_contact` RPC (phone only for matched pair), donor feed, requester tracking, coordinator dashboard (open requests, unmatched urgency, avg response time), in-app notifications (table + Supabase Realtime + polling fallback), English/Tamil toggle, Tiruchirappalli seed data + 3 demo logins, and RLS on every table with SQL tests.
> - **DROP for MVP (defer to "Future work" in README)**: `verification_documents` + Storage + signed URLs; `UserManagement` CRUD, `HospitalApprovals`, `ReportsAnalytics`, `SystemSettings`; `pg_cron` (filter `expires_at > now()` in queries and expose `expire_stale_requests()` for the coordinator); `donations` feedback/reliability UI (keep `donations` table, skip feedback UI); Leaflet/map and Three.js (add only if time remains after Phase 7).

---

## 1. Repository File Tree & Responsibilities

> Note: `.git` is not yet initialized in `u:\hackathon-blood-donor`. `node_modules/` directories are omitted; `frontend/dist/` currently contains pre-built static artifacts.

```text
hackathon-blood-donor/
├── README.md                                  # Project overview, API table, MERN setup instructions
├── backend/
│   ├── .env                                   # LIVE environment config (contains committed secrets!)
│   ├── package.json                           # Express/Mongoose/Socket.io/JWT/Cloudinary/Nodemailer deps
│   ├── server.js                              # Express entry point, Socket.io init, middleware, route mounting, cron start
│   ├── seed.js                                # CLI script seeding 5 donors, 3 requesters, 3 hospitals, 1 admin (pan-India)
│   ├── config/
│   │   ├── cloudinary.js                      # Configures Cloudinary v2 SDK from env vars
│   │   ├── db.js                              # Mongoose connection wrapper
│   │   └── socket.js                          # Socket.io server setup, online user map, room join/leave, location relay
│   ├── models/
│   │   ├── User.js                            # User schema (donor/requester/hospital/admin), 2dsphere geo, docs, bcrypt hook
│   │   ├── BloodRequest.js                    # Request schema, urgency, compatibilityMode, notifiedDonors[], expiresAt
│   │   ├── Donation.js                        # Active/completed donation link, donorLocation, mutual feedback
│   │   ├── Notification.js                    # Persistent user notification records
│   │   ├── OTP.js                             # 6-digit OTP records with Mongo TTL index
│   │   ├── Report.js                          # Report metadata schema (NEVER USED in codebase)
│   │   └── AdminLog.js                        # Admin action audit log schema
│   ├── middleware/
│   │   ├── auth.js                            # Bearer JWT verification + banned/suspended check
│   │   ├── rbac.js                            # Role-based route guard middleware
│   │   ├── validate.js                        # Zod req.body validation wrapper (sets req.validatedBody)
│   │   ├── rateLimiter.js                     # express-rate-limit instances (api: 100/15m, login: 5/15m, otp: 3/5m)
│   │   ├── security.js                        # helmet, cors, express-mongo-sanitize, 10MB body parser
│   │   └── upload.js                          # Multer + CloudinaryStorage (jpg/png/pdf, 5MB max)
│   ├── validations/
│   │   ├── authValidation.js                  # Zod schemas: register, login, verifyOtp, forgotPassword, resetPassword
│   │   ├── requestValidation.js               # Zod schemas: createRequest, updateRequestStatus
│   │   └── userValidation.js                  # Zod schemas: updateProfile, updateVerification, feedback
│   ├── utils/
│   │   ├── bloodCompatibility.js              # ABO/Rh recipient-to-donor compatibility map
│   │   ├── emailService.js                    # Nodemailer Gmail SMTP sender (OTP + verification status HTML emails)
│   │   ├── geoUtils.js                        # Haversine distance calculator (unused) + kmToMeters helper
│   │   └── helpers.js                         # JWT signer, Math.random OTP generator, response wrappers, asyncHandler
│   ├── services/
│   │   ├── authService.js                     # Registration, 2-step password+OTP login, password reset
│   │   ├── locationService.js                 # User coordinate updates + $near query helper (findNearby unused)
│   │   ├── matchingService.js                 # Donor eligibility query ($near + 90-day check), broadcast, rebroadcast
│   │   ├── notificationService.js             # DB notification creation + Socket.io push + read receipts
│   │   ├── otpService.js                      # OTP generation, dev console logging, 5-attempt verification
│   │   └── reportService.js                   # Dashboard aggregations + ExcelJS & PDFKit stream generation
│   ├── controllers/
│   │   ├── authController.js                  # Thin handlers for register, login, verifyOTP, forgot/reset password, getMe
│   │   ├── userController.js                  # Profile update, Cloudinary doc upload, location, availability, donor profile
│   │   ├── bloodRequestController.js          # Create/accept/status/list/getById for blood requests
│   │   ├── donationController.js              # Donation history, getById, mutual feedback + reliability recalculation
│   │   ├── notificationController.js          # Paginated notifications, mark read, mark all read
│   │   ├── verificationController.js          # Pending verification queue, approve/reject user & individual docs
│   │   ├── reportController.js                # Dashboard stats & Excel/PDF report download
│   │   └── adminController.js                 # System overview, user CRUD, hospital approvals, request monitor, logs
│   ├── routes/                                # Express routers for the 8 controllers above
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── bloodRequestRoutes.js
│   │   ├── donationRoutes.js
│   │   ├── notificationRoutes.js
│   │   ├── verificationRoutes.js
│   │   ├── reportRoutes.js
│   │   └── adminRoutes.js
│   └── jobs/
│       └── requestExpiry.js                   # node-cron (* * * * *) expiring requests & rebroadcasting at 3/6/9 min
└── frontend/
    ├── index.html                             # HTML shell loading Google Font Inter
    ├── package.json                           # React 19, Vite 7, Tailwind v4, RHF, Zod, Framer Motion, Axios, Socket.io, Leaflet
    ├── vite.config.js                         # Vite + Tailwind v4 plugin + /api proxy to localhost:5000
    ├── eslint.config.js                       # ESLint 9 flat config
    ├── public/vite.svg                        # Default Vite icon
    ├── dist/                                  # Pre-built production bundle (should not be tracked)
    └── src/
        ├── main.jsx                           # React root mount
        ├── App.jsx                            # BrowserRouter + Auth/Notification providers + role routes
        ├── index.css                          # Tailwind v4 + CSS vars + gradient/badge/glass/skeleton utilities
        ├── assets/react.svg                   # Default React icon (unused)
        ├── lib/utils.js                       # clsx + tailwind-merge `cn()` helper (unused)
        ├── utils/
        │   ├── dateUtils.js                   # Relative time, en-IN date formatting, countdown helper
        │   └── validations.js                 # Client Zod schemas (register, login, otp, createRequest, forgot/reset)
        ├── services/
        │   ├── api.js                         # Axios instance attaching localStorage JWT + 401 redirect
        │   ├── apiServices.js                 # Grouped Axios API wrappers for all 8 backend modules
        │   └── socket.js                      # Socket.io client singleton
        ├── context/
        │   ├── AuthContext.jsx                # JWT/user state, /auth/me hydration, Socket.io lifecycle
        │   └── NotificationContext.jsx        # Notification list, unreadCount, Socket.io listeners, urgent modal state
        ├── components/
        │   ├── auth/ProtectedRoute.jsx        # Auth & role route guard
        │   ├── common/index.jsx               # StatusCard (unused), Skeleton, SkeletonCard, EmptyState, Badge, StatsCard
        │   ├── layout/
        │   │   ├── DashboardLayout.jsx        # Sidebar + Header + main Outlet + BottomNav + UrgentNotificationModal
        │   │   ├── Header.jsx                 # Non-functional search bar, dark mode toggle, notification popover
        │   │   ├── Sidebar.jsx                # Collapsible role-based desktop sidebar
        │   │   └── BottomNav.jsx              # Fixed mobile bottom nav per role
        │   └── notifications/
        │       └── UrgentNotificationModal.jsx # Full-screen modal for urgent blood request broadcasts
        └── pages/
            ├── Landing.jsx                    # Marketing hero, hardcoded fake stats, 3-step cards, CTA, footer
            ├── Login.jsx                      # 2-step password + OTP login form
            ├── Register.jsx                   # Role picker (donor/requester/hospital) + signup form
            ├── ForgotPassword.jsx             # 3-step email -> 6-box OTP + password strength -> success redirect
            ├── Profile.jsx                    # User details, doc upload, donor stats & 90-day cooldown banner
            ├── donor/
            │   ├── DonorDashboard.jsx         # Availability toggle, verification banner, stats, recent pending requests
            │   └── DonorRequests.jsx          # Matched pending requests list with expiry countdown & Accept action
            ├── requester/
            │   ├── RequesterDashboard.jsx     # Verification banner, stats, recent requests + acceptedDonor phone
            │   └── CreateRequest.jsx          # Blood group grid, units, urgency, compatibilityMode, browser GPS, notes
            ├── hospital/
            │   └── HospitalDashboard.jsx      # System-wide stats & recent requests list
            └── admin/
                ├── AdminDashboard.jsx         # KPIs (with hardcoded % trends), blood group & status bars, logs
                ├── UserManagement.jsx         # Paginated user table + Create/Edit/View/Status/Delete modals
                ├── HospitalApprovals.jsx      # Hospital verification tabs, doc modal, approve/reject
                ├── VerificationQueue.jsx      # Pending user verification cards + doc links + approve/reject
                ├── BloodRequestsMonitor.jsx   # Filterable/sortable request table + detail modal
                ├── ReportsAnalytics.jsx       # Export UI triggering server Excel/PDF downloads
                └── SystemSettings.jsx         # Static config cards + paginated AdminLog viewer
```

---

## 2. Mongoose Models → Proposed Postgres Schema

> Role consolidation note: The existing app uses `['donor', 'requester', 'hospital', 'admin']`. For **BloodBridge**, roles simplify to `['requester', 'donor', 'coordinator']` (where `coordinator` absorbs hospital & admin coordination workflows).

| Mongoose Model | Proposed Postgres Table(s) | Columns & Types | Keys, Constraints & Indexes |
|---|---|---|---|
| `User` (`models/User.js`) | `profiles` (linked to `auth.users`) | `id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`<br>`full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100)`<br>`email text NOT NULL UNIQUE`<br>`phone text NOT NULL UNIQUE CHECK (phone ~ '^\d{10}$')`<br>`role user_role NOT NULL DEFAULT 'requester'` (`'requester' \| 'donor' \| 'coordinator'`)<br>`blood_group blood_group_enum` (`'A+'..'O-'`)<br>`avatar_url text DEFAULT ''`<br>`lat double precision`, `lng double precision`, `address text DEFAULT ''`, `locality text DEFAULT ''`, `location_updated_at timestamptz`<br>`verification_status verification_status_enum NOT NULL DEFAULT 'pending'`<br>`account_status account_status_enum NOT NULL DEFAULT 'active'`<br>`is_available boolean NOT NULL DEFAULT true`<br>`last_donation_date timestamptz`, `next_eligible_date timestamptz`<br>`total_donations integer NOT NULL DEFAULT 0 CHECK (total_donations >= 0)`<br>`reliability_score integer NOT NULL DEFAULT 100 CHECK (reliability_score BETWEEN 0 AND 100)`<br>`positive_feedback integer NOT NULL DEFAULT 0`, `negative_feedback integer NOT NULL DEFAULT 0`<br>`organization_name text` (optional hospital/blood-bank name for coordinators)<br>`license_number text`<br>`preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta'))`<br>`created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()` | **PK**: `id`<br>**FK**: `id → auth.users(id)`<br>**Indexes**: `idx_profiles_role`, `idx_profiles_blood_group`, `idx_profiles_verification_status`, `idx_profiles_donor_match (role, blood_group, is_available, account_status, verification_status, next_eligible_date)`, GiST/PostGIS or B-tree `(lat, lng)` if PostGIS is enabled.<br>**Security**: `phone` & `email` protected via RLS + private view/RPC (`donor_public_summary` or RPC returns `phone` only after match acceptance). |
| `User.documents[]` (embedded array in `User.js`) | **DEFERRED for MVP** (`verification_documents` in Future Work) | — | Dropped for MVP to focus on core emergency matching loop. |
| `BloodRequest` (`models/BloodRequest.js`) | `blood_requests` | `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`<br>`requester_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`<br>`blood_group blood_group_enum NOT NULL`<br>`units_needed integer NOT NULL CHECK (units_needed BETWEEN 1 AND 10)`<br>`urgency urgency_enum NOT NULL DEFAULT 'normal'` (`'normal' \| 'urgent' \| 'critical'`)<br>`compatibility_mode compat_mode_enum NOT NULL DEFAULT 'priority'` (`'exact' \| 'priority' \| 'compatible'`)<br>`status request_status_enum NOT NULL DEFAULT 'open'` (`'open' \| 'matched' \| 'in_progress' \| 'fulfilled' \| 'expired' \| 'cancelled'`)<br>`lat double precision NOT NULL`, `lng double precision NOT NULL`, `address text NOT NULL DEFAULT ''`, `locality text NOT NULL DEFAULT ''`<br>`search_radius_km integer NOT NULL DEFAULT 10 CHECK (search_radius_km BETWEEN 1 AND 50)`<br>`accepted_donor_id uuid REFERENCES profiles(id) ON DELETE SET NULL`<br>`matched_at timestamptz`<br>`hospital_name text DEFAULT ''`<br>`notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 500)`<br>`broadcast_count integer NOT NULL DEFAULT 0`<br>`last_broadcast_at timestamptz`<br>`expires_at timestamptz NOT NULL`<br>`fulfilled_at timestamptz`<br>`created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()` | **PK**: `id`<br>**FK**: `requester_id → profiles(id)`, `accepted_donor_id → profiles(id)`<br>**Indexes**: `idx_requests_status_urgency (status, urgency, expires_at)`, `idx_requests_requester (requester_id, created_at DESC)`, `idx_requests_donor (accepted_donor_id)`, `idx_requests_blood_group (blood_group)` |
| `BloodRequest.notifiedDonors[]` (embedded array) | `request_matches` | `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`<br>`request_id uuid NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE`<br>`donor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`<br>`compatibility_rank integer NOT NULL` (1 = exact, 2 = compatible)<br>`distance_km numeric(6,2)`<br>`response match_response_enum NOT NULL DEFAULT 'pending'` (`'pending' \| 'accepted' \| 'declined'`)<br>`notified_at timestamptz NOT NULL DEFAULT now()`<br>`responded_at timestamptz` | **PK**: `id`<br>**Unique**: `(request_id, donor_id)`<br>**FK**: `request_id → blood_requests(id)`, `donor_id → profiles(id)`<br>**Index**: `idx_matches_donor_pending (donor_id, response)` |
| `Donation` (`models/Donation.js`) | `donations` | `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`<br>`donor_id uuid NOT NULL REFERENCES profiles(id)`<br>`requester_id uuid NOT NULL REFERENCES profiles(id)`<br>`request_id uuid NOT NULL UNIQUE REFERENCES blood_requests(id) ON DELETE CASCADE`<br>`blood_group blood_group_enum NOT NULL`<br>`status donation_status_enum NOT NULL DEFAULT 'scheduled'` (`'scheduled' \| 'in_progress' \| 'completed' \| 'cancelled'`)<br>`donor_lat double precision`, `donor_lng double precision`<br>`completed_at timestamptz`<br>`donor_rating feedback_rating_enum`, `donor_comment text CHECK (char_length(donor_comment) <= 500)`, `donor_feedback_at timestamptz`<br>`requester_rating feedback_rating_enum`, `requester_comment text CHECK (char_length(requester_comment) <= 500)`, `requester_feedback_at timestamptz`<br>`created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()` | **PK**: `id`<br>**Unique**: `request_id` (prevents duplicate donation rows per request!)<br>**FK**: `donor_id`, `requester_id`, `request_id`<br>**Indexes**: `idx_donations_donor (donor_id, created_at DESC)`, `idx_donations_requester (requester_id, created_at DESC)`, `idx_donations_status (status)` |
| `Notification` (`models/Notification.js`) | `notifications` | `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`<br>`recipient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`<br>`type notification_type_enum NOT NULL`<br>`title text NOT NULL CHECK (char_length(title) <= 200)`<br>`message text NOT NULL CHECK (char_length(message) <= 500)`<br>`payload jsonb NOT NULL DEFAULT '{}'::jsonb`<br>`is_read boolean NOT NULL DEFAULT false`<br>`is_urgent boolean NOT NULL DEFAULT false`<br>`read_at timestamptz`<br>`created_at timestamptz NOT NULL DEFAULT now()` | **PK**: `id`<br>**FK**: `recipient_id → profiles(id)`<br>**Index**: `idx_notifications_recipient_unread (recipient_id, is_read, created_at DESC)` |
| `AdminLog` (`models/AdminLog.js`) | `activity_logs` | `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`<br>`actor_id uuid REFERENCES profiles(id) ON DELETE SET NULL`<br>`action text NOT NULL`<br>`target_type text NOT NULL`<br>`target_id uuid`<br>`target_name text`<br>`details text`<br>`metadata jsonb NOT NULL DEFAULT '{}'::jsonb`<br>`created_at timestamptz NOT NULL DEFAULT now()` | **PK**: `id`<br>**FK**: `actor_id → profiles(id)`<br>**Index**: `idx_activity_logs_created (created_at DESC)`, `idx_activity_logs_action (action)` |
| `OTP` (`models/OTP.js`) | **DROP** (handled by Supabase Auth) | — | Replaced by Supabase Auth email/OTP verification & recovery tokens. |
| `Report` (`models/Report.js`) | **DROP** (unused model; client-side CSV/JSON export or view) | — | No table needed unless persistent export history is added later. |

---

## 3. Express Routes / Controllers / Middleware → Supabase Equivalent

### 3.1 Middleware & Infrastructure
| Express Layer | Current Implementation | Supabase Equivalent |
|---|---|---|
| `middleware/auth.js` | Verifies HS256 Bearer JWT, queries `User`, rejects `banned`/`suspended` | **Supabase Auth JWT** validated automatically by PostgREST + RLS helpers `auth.uid()` and `is_active_user()` inside policies/RPCs. |
| `middleware/rbac.js` | `rbac(...allowedRoles)` checks `req.user.role` | **RLS policies + RPC role checks** (`current_user_role()`) in Postgres + React `ProtectedRoute` UI guard. |
| `middleware/validate.js` + `validations/*.js` | Zod schema check on `req.body` | **Dual validation**: Client Zod schemas before submit + Postgres `CHECK` constraints, `ENUM`s, and parameter validation inside RPCs. |
| `middleware/rateLimiter.js` | `express-rate-limit` in-memory store (100/15m API, 5/15m login, 3/5m OTP) | **Supabase Auth built-in rate limits** + **Postgres RPC rate-limit checks** (e.g., max active/recent requests per requester per hour, max match attempts per minute). |
| `middleware/security.js` | `helmet`, `cors`, `express-mongo-sanitize`, JSON limit | **GitHub Pages static hosting + Supabase API gateway** (no Mongo NoSQL surface; parameterized PostgREST/RPC queries prevent SQLi; CSP/referrer meta/headers). |
| `middleware/upload.js` + `config/cloudinary.js` | Multer + Cloudinary (`blood-donor-platform` folder) | **DROPPED for MVP** (Future work: Supabase Storage private bucket + signed URLs) |
| `config/socket.js` | Unauthenticated Socket.io rooms (`user_<id>`, `request_<id>`) | **Supabase Realtime** (`postgres_changes` filtered by RLS on `notifications` and `blood_requests`) + **polling fallback** |
| `jobs/requestExpiry.js` | `node-cron` every 1 min: expire pending requests, rebroadcast at 3/6/9 min | **DB-level `expires_at > now()` filtering** in queries/RPCs + `expire_stale_requests()` RPC exposed for Coordinator (`pg_cron` deferred to Future Work). |

### 3.2 Route-by-Route Mapping

| Express Endpoint | Controller / Service | Supabase Equivalent | Mechanism |
|---|---|---|---|
| `POST /api/auth/register` | `authController.register` | `supabase.auth.signUp()` + `handle_new_user` trigger / `create_profile` | Auth + Trigger (role constrained to `donor`/`requester`; `coordinator` restricted) |
| `POST /api/auth/login` & `POST /api/auth/verify-otp` | `authController.login` / `verifyOTP` | `supabase.auth.signInWithPassword()` (or `signInWithOtp` / MFA) | Supabase Auth |
| `POST /api/auth/forgot-password` & `reset-password` | `authController.forgotPassword` / `resetPassword` | `supabase.auth.resetPasswordForEmail()` + `supabase.auth.updateUser({ password })` | Supabase Auth |
| `GET /api/auth/me` | `authController.getMe` | `supabase.auth.getSession()` + `SELECT * FROM profiles WHERE id = auth.uid()` | Direct query + RLS (`id = auth.uid()`) |
| `PUT /api/users/profile` | `userController.updateProfile` | `UPDATE profiles SET full_name, blood_group, address, lat, lng, preferred_language ... WHERE id = auth.uid()` (preventing role/verification/reliability tampering!) | Direct query + Column-restricted RLS / `BEFORE UPDATE` trigger |
| `POST /api/users/upload-document` | `userController.uploadDocument` | **DROP for MVP** (Future work: Supabase Storage + signed URLs) | — |
| `PUT /api/users/location` | `userController.updateLocation` | `UPDATE profiles SET lat, lng, address, location_updated_at = now() WHERE id = auth.uid()` | Direct query + RLS |
| `PUT /api/users/toggle-availability` | `userController.toggleAvailability` | `UPDATE profiles SET is_available = NOT is_available WHERE id = auth.uid() AND role = 'donor'` | Direct query + RLS |
| `GET /api/users/donor/:id` | `userController.getDonorProfile` | `get_donor_public_summary(donor_id)` RPC or restricted view (**NO phone/email/exact GPS!**) | RPC / RLS-safe View |
| `POST /api/requests` | `bloodRequestController.createRequest` + `MatchingService.broadcastRequest` | `create_blood_request_and_match(...)` RPC (`SECURITY DEFINER`) — rate-limited, validates inputs, inserts request, runs matching algorithm (blood compatibility + distance + 90-day cooldown), populates `request_matches` & `notifications`, returns ranked matched donors (without phone!) | **RPC (`SECURITY DEFINER`)** |
| `POST /api/requests/:id/accept` | `bloodRequestController.acceptRequest` | `accept_blood_request(request_id)` RPC (`SECURITY DEFINER`) — atomic `UPDATE ... WHERE status = 'open' AND expires_at > now()`, verifies donor eligibility & 90-day cooldown, creates `donations` row, notifies requester, and **returns requester/donor contact ONLY to the matched pair** | **RPC (`SECURITY DEFINER`)** |
| `PUT /api/requests/:id/status` | `bloodRequestController.updateRequestStatus` | `transition_request_status(request_id, new_status)` RPC — enforces valid state transitions (`open → matched → in_progress → fulfilled` or `cancelled`), updates `donations`, increments `total_donations`, sets `last_donation_date` & `next_eligible_date = now() + 90 days` | **RPC (`SECURITY DEFINER`)** |
| `GET /api/requests/my-requests` | `bloodRequestController.getMyRequests` | Direct query on `blood_requests` (`requester_id = auth.uid()`) + `get_matched_contact(request_id)` RPC for matched donor phone | Direct query + RLS + Contact RPC |
| `GET /api/requests/donor-requests` | `bloodRequestController.getDonorRequests` | Direct query on `request_matches` joined with `blood_requests` (`donor_id = auth.uid()`) or `get_donor_feed()` RPC (hiding requester phone until accepted) | Direct query / RPC + RLS |
| `GET /api/requests/all` | `bloodRequestController.getAllRequests` | Direct query on `blood_requests` (allowed only when `role = 'coordinator'`) | Direct query + RLS (`is_coordinator()`) |
| `GET /api/requests/:id` | `bloodRequestController.getRequestById` | Direct query scoped by RLS (requester, matched donor, or coordinator) + `get_matched_contact(request_id)` RPC | RLS + Contact RPC |
| `GET /api/donations/history` & `/:id` | `donationController.getDonationHistory` / `getById` | Direct query on `donations` where `donor_id = auth.uid() OR requester_id = auth.uid() OR is_coordinator()` | Direct query + RLS |
| `POST /api/donations/feedback` | `donationController.submitFeedback` | **DROP UI for MVP** (keep `donations` table; feedback RPC/UI deferred to Future Work) | — |
| `GET /api/notifications`, `PUT /:id/read`, `/read-all` | `notificationController.*` | Direct `SELECT` / `UPDATE` on `notifications` (`recipient_id = auth.uid()`) | Direct query + RLS |
| `GET /api/verification/pending`, `PUT /update`, `/document` | `verificationController.*` | **DROP for MVP** (profiles seeded verified for demo / future coordinator verification queue) | — |
| `GET /api/reports/dashboard` & `POST /generate` | `reportController.*` | `get_coordinator_metrics()` RPC (open requests, unmatched urgency, avg response time); export UI dropped for MVP | **RPC** |
| `GET/POST/PUT/DELETE /api/admin/*` | `adminController.*` | Coordinator dashboard queries via RLS + `expire_stale_requests()` & `get_coordinator_metrics()` RPCs (`UserManagement`, `HospitalApprovals`, `SystemSettings` dropped for MVP) | **RLS + RPC** |
| `GET /api/health` | `server.js` | **DROP** (not needed for static + Supabase) | — |

---

## 4. Auth Flow Mapping (JWT/Bcrypt/OTP → Supabase Auth)

| Aspect | Existing MERN Flow | Target Supabase Auth Flow |
|---|---|---|
| **Credential Storage** | `User.password` hashed with `bcryptjs` (salt rounds 12) in MongoDB | Managed by `auth.users` in Supabase Auth |
| **Registration** | `POST /api/auth/register` creates `User`, generates 6-digit OTP via `Math.random()`, emails via Gmail SMTP | `supabase.auth.signUp({ email, password, options: { data: { full_name, phone, role, blood_group } } })`; Postgres `AFTER INSERT ON auth.users` trigger inserts into `public.profiles` (enforcing `role IN ('donor', 'requester')` so users cannot self-assign `coordinator`) |
| **Login** | Step 1: password check → Step 2: 6-digit OTP via email → returns `7d` JWT stored in `localStorage` | `supabase.auth.signInWithPassword({ email, password })` (plus optional email OTP / magic link `signInWithOtp`). Session JWT managed & auto-refreshed in memory/storage by `@supabase/supabase-js` |
| **Password Reset** | Custom 3-step `forgot-password` + `reset-password` using `OTP` collection | `supabase.auth.resetPasswordForEmail()` → redirect to `#/reset-password` → `supabase.auth.updateUser({ password })` |
| **Role & Status Enforcement** | Express `auth.js` checks `banned`/`suspended`; `rbac.js` checks `req.user.role` | Every RLS policy & RPC checks `profiles.account_status = 'active'` and `profiles.role`; frontend `ProtectedRoute` reads `profiles.role` from `AuthContext` |
| **Demo Accounts** | `seed.js` created pre-verified Mongo users | `supabase/seed.sql` seeds realistic Tiruchirappalli `auth.users` + `profiles` + requests/donations for instant demo sign-in (`requester`, `donor`, `coordinator`) |

---

## 5. React Pages, Components, Hooks, Contexts & State Flow → KEEP / ADAPT / DROP

### 5.1 Contexts, Services & Utilities
| File | Current Purpose | Decision | Notes |
|---|---|---|---|
| `src/context/AuthContext.jsx` | Manages `token` in `localStorage`, calls `/auth/me`, connects Socket.io | **ADAPT** | Replace Axios/JWT with `supabase.auth.getSession()` + `onAuthStateChange` + `profiles` fetch via `profileService`. |
| `src/context/NotificationContext.jsx` | Loads `/notifications`, listens to Socket.io `system_notification` & `request_broadcast` | **ADAPT** | Replace Axios + Socket.io with `notificationService` + Supabase Realtime `postgres_changes` subscription on `notifications` filtered by `recipient_id`. |
| `src/services/api.js` | Axios instance with `/api` baseURL & Bearer token interceptor | **DROP** | Replaced by single `src/lib/supabase.js` client. |
| `src/services/apiServices.js` | 8 Axios service objects | **ADAPT / REPLACE** | Split into clean Supabase service modules (`authService.js`, `profileService.js`, `requestService.js`, `donationService.js`, `notificationService.js`, `coordinatorService.js`) so components never call `supabase` directly. |
| `src/services/socket.js` | Socket.io client wrapper | **DROP** | Replaced by Supabase Realtime channels inside services/contexts. |
| `src/utils/dateUtils.js` | `formatDistanceToNow`, `formatDate`, `formatDateTime`, `getTimeRemaining` | **ADAPT** | Add Tamil (`ta-IN`) locale support and bilingual relative time strings. |
| `src/utils/validations.js` | Zod schemas for forms | **ADAPT** | Align fields with Supabase schema (`coordinator` role, Tiruchirappalli coords, remove custom `otpSchema` if standard password auth is used). |
| `src/lib/utils.js` | `cn()` class merger | **KEEP** | Useful utility once styled components are refactored. |

### 5.2 Components & Layouts
| File | Current Purpose | Decision | Notes |
|---|---|---|---|
| `src/components/auth/ProtectedRoute.jsx` | Checks `loading`, `isAuthenticated`, `allowedRoles` | **ADAPT** | Add `accountStatus` check (`suspended`/`banned` screen) and update role home map (`/requester`, `/donor`, `/coordinator`). |
| `src/components/layout/DashboardLayout.jsx` | Renders `Sidebar`, `Header`, `<Outlet />`, `BottomNav`, `UrgentNotificationModal` | **ADAPT** | Redesign shell with custom BloodBridge design system + language toggle (`EN` / `தமிழ்`). |
| `src/components/layout/Sidebar.jsx` | Desktop nav per role (`donor`, `requester`, `hospital`, `admin`) | **ADAPT** | Consolidate `hospital` + `admin` into `coordinator`; remove dead links (`Profile` duplicated as `/verification` and `/verify-donors`). |
| `src/components/layout/Header.jsx` | Non-functional search bar, dark mode toggle, notification bell dropdown | **ADAPT** | Remove dead search bar (or wire it cleanly), add **EN/TA language toggle**, fix keyboard accessibility & aria labels. |
| `src/components/layout/BottomNav.jsx` | Mobile bottom navigation bar | **ADAPT** | Update routes for `requester` / `donor` / `coordinator`, 360px tested touch targets. |
| `src/components/notifications/UrgentNotificationModal.jsx` | Urgent request modal with pulsing header & "View & Accept" | **ADAPT** | Restyle without generic slop; wire directly to one-tap "I can donate" / request detail action. |
| `src/components/common/index.jsx` | `StatusCard` (unused), `Skeleton`, `SkeletonCard`, `EmptyState`, `Badge`, `StatsCard` | **ADAPT** | Drop unused `StatusCard`, redesign `Badge`/`StatsCard`/`EmptyState` with custom tokens (no default purple/generic gradients). |

### 5.3 Pages
| File | Current Purpose | Decision | Notes |
|---|---|---|---|
| `src/pages/Landing.jsx` | Hero with blobs, hardcoded fake stats (`10,000+`), 3-step cards | **ADAPT (Redesign)** | Complete UI overhaul (anti-"AI slop"), real Tiruchirappalli context, EN/TA support; Three.js dropped for MVP unless time remains after Phase 7. |
| `src/pages/Login.jsx` | 2-step email/phone + password + OTP login | **ADAPT** | Supabase Auth email/password login + 3 demo logins (`requester`, `donor`, `coordinator`); remove broken custom OTP step. |
| `src/pages/Register.jsx` | 2-step role picker (`donor`/`requester`/`hospital`) + signup | **ADAPT** | Allow `requester` and `donor` registration (roles clamped by DB trigger); show validation errors for all fields. |
| `src/pages/ForgotPassword.jsx` | 3-step custom OTP password reset | **ADAPT** | Simplify to Supabase `resetPasswordForEmail` + password update recovery view. |
| `src/pages/Profile.jsx` | Profile info, Cloudinary doc upload, donor stats & 90-day banner | **ADAPT** | Editable profile/location (Tiruchirappalli wards/landmarks), donor availability toggle & 90-day cooldown; doc upload dropped for MVP. |
| `src/pages/donor/DonorDashboard.jsx` | Availability toggle, verification banner, stats, recent pending requests | **ADAPT** | Connect to Supabase, show 90-day eligibility countdown, active matched donation & clear next action. |
| `src/pages/donor/DonorRequests.jsx` | Pending requests with countdown & Accept button | **ADAPT** | Ranked matching requests, distance from donor, one-tap "I can donate" (`accept_blood_request`), status progression (`matched → in_progress → fulfilled`), revealed requester contact after match. |
| `src/pages/requester/RequesterDashboard.jsx` | Active/fulfilled stats, recent requests showing accepted donor phone | **ADAPT** | Show real-time status flow (`open → matched → fulfilled`), ranked matching donors preview, donor contact revealed ONLY once matched via `get_matched_contact`. |
| `src/pages/requester/CreateRequest.jsx` | Blood group selector, units, urgency, compatibilityMode, browser GPS | **ADAPT** | Add Tiruchirappalli hospital/locality presets + manual/GPS coordinates fallback; immediately show ranked matched donors upon creation ("Beyond Information"). |
| `src/pages/hospital/HospitalDashboard.jsx` | High-level hospital stats & recent requests | **DROP / MERGE** | Merged into `CoordinatorDashboard`. |
| `src/pages/admin/AdminDashboard.jsx` | System KPIs (hardcoded % trends), bar stats, activity log | **ADAPT → CoordinatorDashboard** | Replace fake `%` deltas with real coordinator KPIs: **open requests**, **unmatched urgency**, **avg response time**, plus `expire_stale_requests()` action. |
| `src/pages/admin/BloodRequestsMonitor.jsx` | Filterable/sortable request table + modal | **ADAPT** | Integrate into Coordinator workspace with live status actions & escalation. |
| `src/pages/admin/VerificationQueue.jsx` | Pending user cards + approve/reject modal | **DROP for MVP** | Deferred to Future Work. |
| `src/pages/admin/HospitalApprovals.jsx` | Separate hospital approval queue | **DROP for MVP** | Deferred to Future Work. |
| `src/pages/admin/UserManagement.jsx` | Full user CRUD table (creates/deletes users) | **DROP for MVP** | Deferred to Future Work. |
| `src/pages/admin/ReportsAnalytics.jsx` | Triggers server ExcelJS / PDFKit download | **DROP for MVP** | Deferred to Future Work. |
| `src/pages/admin/SystemSettings.jsx` | Static cards (expiry, 90-day cooldown) + `AdminLog` table | **DROP for MVP** | Deferred to Future Work. |

> **Broken/Placeholder Routing in Existing `App.jsx`**:
> - `/donor/history` renders `<DonorDashboard />` (no actual history page).
> - `/requester/track` and `/requester/history` both render `<RequesterDashboard />`.
> - `/donor/verification`, `/requester/verification`, and `/hospital/verify-donors` all render `<Profile />` (hospitals don't even get a verification queue!).
> - `/hospital/active`, `/hospital/history`, and `/hospital/reports` all render `<HospitalDashboard />`.
> - Uses `BrowserRouter`, which breaks deep links/refreshes on GitHub Pages (must become `HashRouter` + Vite `base`).

---

## 6. Environment Variables, Secrets, Third-Party APIs, File Uploads & Cron Jobs

### 6.1 Environment Variables & Secrets Found
From `backend/.env` (currently present on disk!):
- `PORT=5000` (server-only — **DROP**)
- `MONGODB_URI=mongodb://localhost:27017/blood-donor-platform` (server-only — **DROP**)
- `JWT_SECRET=your_jwt_secret_key_change_this_in_production` (weak default — **DROP**)
- `JWT_EXPIRE=7d` (**DROP**)
- `OTP_EXPIRE_MINUTES=3` (**DROP**)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, **`CLOUDINARY_API_SECRET`** (**CRITICAL: live secret committed on disk — rotate & scrub from history!**)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, **`SMTP_PASS`** (**CRITICAL: live Gmail App Password committed on disk — revoke/rotate & remove!**)
- `CLIENT_URL=http://localhost:5173` (**DROP**)
- `NODE_ENV=development` (**DROP**)

Frontend env vars used:
- `VITE_API_URL` (Axios) → **REPLACE** with `VITE_SUPABASE_URL`
- `VITE_SOCKET_URL` (Socket.io) → **REPLACE** with `VITE_SUPABASE_ANON_KEY`

### 6.2 Third-Party APIs & Services
- **Cloudinary (`cloudinary`, `multer-storage-cloudinary`)**: Document storage → migrate to **Supabase Storage**.
- **Gmail SMTP (`nodemailer`)**: OTP & verification status emails → OTP/password reset handled by **Supabase Auth**; optional verification status email via Supabase Edge Function (if needed) or in-app Realtime notifications.
- **Leaflet / OpenStreetMap (`leaflet`, `react-leaflet`)**: Installed in `frontend/package.json` but **never imported anywhere** in `frontend/src/`. Can either be dropped (if using clean distance/coordinate UI) or used intentionally if a map view is needed.
- **Google Fonts (`Inter`)**: Loaded in `frontend/index.html` → replace with custom display + body + Tamil-capable fonts (`Noto Sans Tamil`, etc.).

### 6.3 File Uploads
- Currently `POST /api/users/upload-document` accepts `jpg/jpeg/png/pdf` ≤ 5MB via Multer and uploads to public Cloudinary URLs (`doc.url` directly linked in `VerificationQueue.jsx` and `HospitalApprovals.jsx`).
- **Risk**: Publicly accessible medical certificates/licenses!
- **Target**: Private Supabase Storage bucket (`verification-docs`) with MIME/size validation and time-limited `createSignedUrl()` for the owner and coordinators.

### 6.4 Cron / Background Jobs
- `backend/jobs/requestExpiry.js` runs every minute via `node-cron`:
  1. Marks `pending` requests past `expiresAt` (10/12/15 min) as `expired` and notifies requester.
  2. Rebroadcasts active requests at 3, 6, and 9 minutes (`+5km` radius up to 50km, widening compatibility from `exact` → `priority` → `compatible`).
- **Static/Serverless Migration**:
  - Filtering `expires_at > now()` in Postgres RPCs/views immediately prevents expired requests from appearing as open.
  - A `expire_and_escalate_requests()` Postgres function can be scheduled via `pg_cron` (on Supabase) or triggered via an Edge Function / coordinator polling fallback.

---

## 7. Existing Bugs & Security Holes

### 7.1 Critical & High Security Vulnerabilities
1. **Committed Live Secrets (`backend/.env`)**: Real `CLOUDINARY_API_SECRET` and Gmail `SMTP_PASS` are present in `backend/.env`, plus weak placeholder `JWT_SECRET`.
2. **Unauthenticated Socket.io & Room Spoofing (`backend/config/socket.js`)**: No JWT handshake verification. Any client can emit `socket.emit('user_online', victimId)` or `socket.emit('join_room', 'user_<victimId>')` to intercept private blood request broadcasts/notifications or emit spoofed `location_update` events.
3. **Broken Object-Level Authorization (IDOR) on PII**:
   - `GET /api/requests/:id` (`bloodRequestController.js:237`) lets **any authenticated user** fetch any request and read `requester.phone`, `requester.email`, `acceptedDonor.phone`, `acceptedDonor.email`, and exact `location`.
   - `GET /api/donations/:id` (`donationController.js:98`) has **no participant/role check** — any authenticated user can read any donation's donor/requester phone and location.
   - `GET /api/users/donor/:id` (`userController.js:86`) exposes exact `location` coordinates & address to any authenticated user.
4. **Race Condition on Request Acceptance (`bloodRequestController.js:47-80`)**: Uses non-atomic `findById` → check `status === 'pending'` → `save()` + `Donation.create()`. Concurrent donors accepting the same request can both succeed, overwriting `acceptedDonor` and creating duplicate `Donation` records.
5. **Authorization / State-Transition Bypass (`bloodRequestController.js:118-174`)**: `updateRequestStatus` does not validate transitions (`expired`/`cancelled` → `completed` is allowed!) and lets either requester or donor unilaterally mark `completed`, repeatedly incrementing `totalDonations` and resetting the 90-day cooldown.
6. **Privilege Escalation / Cross-Hospital Verification (`verificationController.js:36-99`)**: Any `hospital` account can approve/reject **any** pending user (including other hospitals or accounts outside its jurisdiction), and `verifyDocument` has no Zod validation (`status` can be arbitrary).
7. **Unvalidated Admin & User Mutations**:
   - `adminController.createUser` and `updateUser` bypass Zod (`validate.js` is not mounted on `adminRoutes.js`), allowing arbitrary fields and unvalidated passwords/emails/phones.
   - `adminController.getAllRequests` passes `req.query.sortBy` directly to `.sort({ [sortBy]: ... })` without an allowlist.
   - `userController.updateLocation` has no Zod schema validation.
   - `userController.updateProfile` allows changing `phone` without resetting `phoneVerified`.
8. **Weak OTP & Incomplete Account-Status Checks**:
   - `helpers.js:15` generates OTPs with `Math.random()` (not CSPRNG `crypto.randomInt`) and stores them in plaintext (`OTP.js`).
   - `authService.login` blocks `banned` users but **allows `suspended` users** to receive OTPs; `authService.verifyLoginOTP` does not re-check `accountStatus` at all.

### 7.2 Functional & Logic Bugs
1. **GeoJSON Coordinate Order Mismatch**: `User.js` / `BloodRequest.js` / `geoUtils.js` use `[lng, lat]`, whereas `backend/validations/requestValidation.js:15` states `"Location must have lat and lng"` — easy client/server inversion bug.
2. **Matching Compatibility Mode No-Op (`utils/bloodCompatibility.js:29-34`)**: `'priority'` and `'compatible'` return the exact same unsorted array; `MatchingService.findEligibleDonors` sorts by `$near` distance only and ignores compatibility priority (e.g., exact group before O-).
3. **90-Day Gap Not Enforced Consistently**: `seed.js` sets `lastDonationDate`/`nextEligibleDate` to `null` for all donors; `User.js` checks `nextEligibleDate`, not `lastDonationDate + 90 days` directly — if `lastDonationDate` is updated without `nextEligibleDate`, eligibility checks diverge.
4. **Silent Geolocation Failure (`CreateRequest.jsx:28-43`)**: If `navigator.geolocation` is unavailable in the browser, `getLocation()` leaves `locationLoading = true` forever!
5. **Missing Hospital Validation Errors (`Register.jsx:223-248`)**: `hospitalName` and `licenseNumber` errors from Zod are never rendered in the JSX.
6. **Hardcoded Fake Trends & Stats**: `AdminDashboard.jsx` hardcodes `+12%`, `+8%`, `+3%`, `+15%` change badges; `Landing.jsx` hardcodes `10,000+ Active Donors`, `5,000+ Lives Saved`, `<15min`, `500+ Hospitals`.
7. **Broken / Placeholder Dashboard Routes (`App.jsx`)**: Multiple sidebar links route to identical dashboard/profile components instead of dedicated views (e.g., `/donor/history`, `/requester/track`, `/hospital/verify-donors`).
8. **Unused Search Query Param**: `adminController.getAllRequests` destructures `search` from `req.query` (`line 381`) and never adds it to `query`.
9. **Non-Persistent Dark Mode (`Header.jsx:12-17`)**: Toggles `dark` class in local component state only; resets on reload.

---

## 8. Dead Code & Unused Dependencies

### 8.1 Unused Dependencies
- **Frontend (`frontend/package.json`)**:
  - `@tanstack/react-table` — never imported anywhere.
  - `leaflet`, `react-leaflet` — never imported anywhere.
  - `clsx`, `tailwind-merge` — only imported in `src/lib/utils.js`, which itself is never imported.
  - *(To remove during Phase 3 migration)*: `axios`, `socket.io-client` (replaced by `@supabase/supabase-js`).
- **Backend (`backend/package.json`)**:
  - Entire `backend/` directory and all 19 dependencies (`express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `socket.io`, `cloudinary`, `multer`, `multer-storage-cloudinary`, `nodemailer`, `node-cron`, `exceljs`, `pdfkit`, `helmet`, `cors`, `express-mongo-sanitize`, `express-rate-limit`, `dotenv`, `zod`, `nodemon`) will be deleted in Phase 3.

### 8.2 Dead Code & Unused Files
- **Backend**:
  - `backend/models/Report.js` — completely unused model.
  - `backend/utils/geoUtils.js` (`calculateDistance`) — never called.
  - `backend/services/locationService.js` (`findNearby`) — never called.
  - `backend/adminController.js` (`search` param in `getAllRequests`) — dead variable.
- **Frontend**:
  - `src/components/common/index.jsx` (`StatusCard`) — never imported.
  - `src/assets/react.svg` & `public/vite.svg` — boilerplate Vite assets.
  - `Header.jsx` — non-functional search input (`<input placeholder="Search..." />` has no `value`/`onChange`), unused `ChevronRight` import.
  - `Sidebar.jsx` — unused imports (`Bell`, `X`, `ChevronDown`) and unused `unreadCount`.
  - `DonorDashboard.jsx` — calls `donationService.getHistory()` (`histRes`) and discards the result.
  - `RequesterDashboard.jsx` — calls `reportService.getDashboardStats()` (`statsRes`) and discards the result.
  - `HospitalDashboard.jsx` — unused imports (`verificationService`, `Building2`, `BarChart3`, `Clock`).
  - `VerificationQueue.jsx` — unused `showDocModal` state and `Search`, `Eye`, `User` imports.
  - `UserManagement.jsx`, `BloodRequestsMonitor.jsx`, `HospitalApprovals.jsx`, `ReportsAnalytics.jsx`, `SystemSettings.jsx`, `AdminDashboard.jsx`, `Profile.jsx`, `UrgentNotificationModal.jsx` — multiple unused Lucide icon & component imports.

---

## 9. Risks of Moving to a Static, Serverless Setup (Supabase + GitHub Pages)

| Risk | Impact | Mitigation Strategy |
|---|---|---|
| **Direct Client DB Access via `anon` Key** | Without Express middleware, any user with the public `anon` key can query PostgREST directly. Weak RLS would leak donor phone numbers, emails, or GPS coordinates. | Enable RLS on **every** table; separate/mask PII so donor phone numbers are never `SELECT`-able publicly and are returned **only** via a `SECURITY DEFINER` RPC (`get_matched_contact`) after a donor accepts a request; add SQL RLS tests for allow + deny cases. |
| **Client-Side Role Tampering on Signup** | A malicious user calling `supabase.auth.signUp()` could pass `role: 'coordinator'` in user metadata. | `handle_new_user` Postgres trigger ignores/clamps self-signup roles to `'requester'` or `'donor'`, and `profiles` RLS/triggers block users from changing their own `role`, `verification_status`, or `account_status`. |
| **No Persistent Node Cron (`node-cron`)** | Background expiry (10–15 min) and 3/6/9-min rebroadcasts stop running without a Node process. | Enforce `expires_at > now()` directly inside matching/feed queries & RPCs; implement `expire_stale_requests()` in Postgres (invocable via `pg_cron` or coordinator/client refresh) so stale requests never stay actionable. |
| **No `service_role` Key in Client** | Frontend cannot call `auth.admin.createUser` / `deleteUser` or send SMTP emails directly. | Never embed `service_role` in Vite; use Supabase Auth for signup/reset, `account_status` (`suspended`/`banned`) for coordinator moderation via RPC, and Supabase Edge Functions only if server secrets are strictly needed. |
| **Client-Side Rate Limiting Is Bypassable** | Removing `express-rate-limit` exposes RPCs to spam requests or repeated accept/reject abuse. | Enforce sliding-window rate limits inside Postgres RPCs (e.g., max requests created per user per 15 min, max accept/feedback attempts) using `created_at` checks + Supabase Auth rate limits. |
| **GitHub Pages SPA Routing & Subpath Assets** | Refreshing `/donor/requests` on `https://<user>.github.io/<repo>/` returns a 404 with `BrowserRouter`. | Set `base: '/<repo-name>/'` (or env-driven base) in `vite.config.js` and use `HashRouter` from `react-router-dom`. |
| **Realtime Connection Drops & Mobile Networks** | Mobile users on 3G/4G in Tiruchirappalli may miss a Realtime WebSocket event. | Pair Supabase Realtime subscriptions with explicit manual refresh controls, visible status badges, and idempotent RPCs. |
| **Bundle Size Bloat (Three.js + Fonts + Icons)** | Shipping large Three.js or PDF/Excel libraries degrades mobile load speed. | Drop `exceljs`/`pdfkit`/`leaflet` if unused; lazy-load the single tasteful Three.js hero scene via `React.lazy()` + `Suspense`; verify chunk sizes in `vite build`. |
