-- ============================================================================
-- BloodBridge (CODEVERSE '26) — Supabase Postgres Schema, RLS Policies & RPCs
-- ============================================================================
-- Security model:
--   1. RLS enabled on EVERY table in public schema.
--   2. Donor/requester phone & email are NEVER publicly readable via PostgREST.
--      Contact info is exposed ONLY via get_matched_contact(request_id) after
--      a donor accepts a request (status in matched/in_progress/fulfilled).
--   3. Self-registration roles are clamped to ('requester', 'donor') by trigger.
--   4. All state transitions, matching, acceptance locking, and rate limits
--      are enforced atomically inside SECURITY DEFINER RPCs with fixed search_path.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('requester', 'donor', 'coordinator');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.blood_group_type AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.urgency_level AS ENUM ('normal', 'urgent', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.compatibility_mode_type AS ENUM ('exact', 'priority', 'compatible');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.request_status_type AS ENUM ('open', 'matched', 'in_progress', 'fulfilled', 'expired', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.match_response_type AS ENUM ('pending', 'accepted', 'declined');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.donation_status_type AS ENUM ('scheduled', 'in_progress', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.account_status_type AS ENUM ('active', 'suspended', 'banned');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.notification_type AS ENUM (
    'blood_request',
    'request_matched',
    'request_in_progress',
    'request_fulfilled',
    'request_expired',
    'request_cancelled',
    'system'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 100),
  email text NOT NULL UNIQUE CHECK (email ~* '^\S+@\S+\.\S+$'),
  phone text NOT NULL UNIQUE CHECK (phone ~ '^\d{10}$'),
  role public.user_role NOT NULL DEFAULT 'requester',
  blood_group public.blood_group_type,
  lat double precision CHECK (lat IS NULL OR (lat BETWEEN -90 AND 90)),
  lng double precision CHECK (lng IS NULL OR (lng BETWEEN -180 AND 180)),
  address text NOT NULL DEFAULT '' CHECK (char_length(address) <= 250),
  locality text NOT NULL DEFAULT '' CHECK (char_length(locality) <= 100),
  is_available boolean NOT NULL DEFAULT true,
  last_donation_date timestamptz,
  total_donations integer NOT NULL DEFAULT 0 CHECK (total_donations >= 0),
  organization_name text NOT NULL DEFAULT '' CHECK (char_length(organization_name) <= 150),
  account_status public.account_status_type NOT NULL DEFAULT 'active',
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_donor_requires_blood_group CHECK (role <> 'donor' OR blood_group IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.blood_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blood_group public.blood_group_type NOT NULL,
  units_needed integer NOT NULL DEFAULT 1 CHECK (units_needed BETWEEN 1 AND 10),
  urgency public.urgency_level NOT NULL DEFAULT 'urgent',
  compatibility_mode public.compatibility_mode_type NOT NULL DEFAULT 'priority',
  status public.request_status_type NOT NULL DEFAULT 'open',
  lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  address text NOT NULL DEFAULT '' CHECK (char_length(address) <= 250),
  locality text NOT NULL DEFAULT '' CHECK (char_length(locality) <= 100),
  hospital_name text NOT NULL DEFAULT '' CHECK (char_length(hospital_name) <= 150),
  search_radius_km integer NOT NULL DEFAULT 15 CHECK (search_radius_km BETWEEN 1 AND 50),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 500),
  accepted_donor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  matched_at timestamptz,
  fulfilled_at timestamptz,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.request_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.blood_requests(id) ON DELETE CASCADE,
  donor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  compatibility_rank integer NOT NULL CHECK (compatibility_rank IN (1, 2)),
  distance_km numeric(6, 2) NOT NULL CHECK (distance_km >= 0),
  match_score numeric(8, 2) NOT NULL DEFAULT 0,
  response public.match_response_type NOT NULL DEFAULT 'pending',
  notified_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  UNIQUE (request_id, donor_id)
);

CREATE TABLE IF NOT EXISTS public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE REFERENCES public.blood_requests(id) ON DELETE CASCADE,
  donor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blood_group public.blood_group_type NOT NULL,
  status public.donation_status_type NOT NULL DEFAULT 'scheduled',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type public.notification_type NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 500),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  is_urgent boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. INDEXES (covering RLS columns & query predicates)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_donor_match
  ON public.profiles(blood_group, is_available, account_status, last_donation_date)
  WHERE role = 'donor';

CREATE INDEX IF NOT EXISTS idx_blood_requests_status_expiry
  ON public.blood_requests(status, urgency, expires_at);
CREATE INDEX IF NOT EXISTS idx_blood_requests_requester
  ON public.blood_requests(requester_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blood_requests_accepted_donor
  ON public.blood_requests(accepted_donor_id)
  WHERE accepted_donor_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_request_matches_donor
  ON public.request_matches(donor_id, response);
CREATE INDEX IF NOT EXISTS idx_request_matches_request
  ON public.request_matches(request_id, match_score ASC);

CREATE INDEX IF NOT EXISTS idx_donations_donor ON public.donations(donor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_donations_requester ON public.donations(requester_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient
  ON public.notifications(recipient_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. PURE HELPER FUNCTIONS (Geo, Blood Compatibility, 90-Day Eligibility, Auth)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.haversine_km(
  lat1 double precision,
  lng1 double precision,
  lat2 double precision,
  lng2 double precision
)
RETURNS double precision
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 6371.0 * 2.0 * asin(
    sqrt(
      LEAST(1.0, GREATEST(0.0,
        power(sin(radians((lat2 - lat1) / 2.0)), 2) +
        cos(radians(lat1)) * cos(radians(lat2)) *
        power(sin(radians((lng2 - lng1) / 2.0)), 2)
      ))
    )
  );
$$;

-- Returns: 1 = exact match, 2 = compatible donor, 0 = incompatible
CREATE OR REPLACE FUNCTION public.is_blood_compatible(
  p_donor public.blood_group_type,
  p_recipient public.blood_group_type,
  p_mode public.compatibility_mode_type DEFAULT 'priority'
)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_donor IS NULL OR p_recipient IS NULL THEN 0
    WHEN p_donor = p_recipient THEN 1
    WHEN p_mode = 'exact' THEN 0
    WHEN p_recipient = 'O+' AND p_donor = 'O-' THEN 2
    WHEN p_recipient = 'A-' AND p_donor = 'O-' THEN 2
    WHEN p_recipient = 'A+' AND p_donor IN ('A-', 'O+', 'O-') THEN 2
    WHEN p_recipient = 'B-' AND p_donor = 'O-' THEN 2
    WHEN p_recipient = 'B+' AND p_donor IN ('B-', 'O+', 'O-') THEN 2
    WHEN p_recipient = 'AB-' AND p_donor IN ('A-', 'B-', 'O-') THEN 2
    WHEN p_recipient = 'AB+' AND p_donor IN ('AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-') THEN 2
    ELSE 0
  END;
$$;

-- Enforces >= 90-day gap since last donation
CREATE OR REPLACE FUNCTION public.is_donor_eligible(p_last_donation timestamptz)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT p_last_donation IS NULL OR p_last_donation <= (now() - interval '90 days');
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles
  WHERE id = (SELECT auth.uid()) AND account_status = 'active';
$$;

CREATE OR REPLACE FUNCTION public.is_coordinator()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'coordinator'
      AND account_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_donor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'donor'
      AND account_status = 'active'
  );
$$;

-- ----------------------------------------------------------------------------
-- 5. TRIGGERS (updated_at, safe signup role clamping, column tamper guard)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_blood_requests_updated_at ON public.blood_requests;
CREATE TRIGGER trg_blood_requests_updated_at
  BEFORE UPDATE ON public.blood_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_donations_updated_at ON public.donations;
CREATE TRIGGER trg_donations_updated_at
  BEFORE UPDATE ON public.donations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Clamp self-signup role to 'requester' or 'donor' (never 'coordinator')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw_role text;
  v_role public.user_role;
  v_blood_group public.blood_group_type;
  v_full_name text;
  v_phone text;
  v_locality text;
  v_lat double precision;
  v_lng double precision;
BEGIN
  v_raw_role := COALESCE(NEW.raw_user_meta_data->>'role', 'requester');
  IF v_raw_role = 'donor' THEN
    v_role := 'donor';
  ELSE
    v_role := 'requester';
  END IF;

  v_full_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1));
  IF char_length(v_full_name) < 2 THEN
    v_full_name := v_full_name || ' User';
  END IF;

  v_phone := COALESCE(NULLIF(regexp_replace(COALESCE(NEW.raw_user_meta_data->>'phone', ''), '\D', '', 'g'), ''), '9999999999');
  IF v_phone !~ '^\d{10}$' THEN
    RAISE EXCEPTION 'Valid 10-digit phone number is required';
  END IF;

  IF NEW.raw_user_meta_data->>'blood_group' IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') THEN
    v_blood_group := (NEW.raw_user_meta_data->>'blood_group')::public.blood_group_type;
  ELSIF v_role = 'donor' THEN
    v_blood_group := 'O+';
  END IF;

  v_locality := COALESCE(NEW.raw_user_meta_data->>'locality', 'Thillai Nagar, Tiruchirappalli');
  v_lat := COALESCE((NEW.raw_user_meta_data->>'lat')::double precision, 10.8240);
  v_lng := COALESCE((NEW.raw_user_meta_data->>'lng')::double precision, 78.6869);

  INSERT INTO public.profiles (
    id, full_name, email, phone, role, blood_group,
    lat, lng, locality, address, preferred_language
  )
  VALUES (
    NEW.id,
    left(v_full_name, 100),
    lower(NEW.email),
    v_phone,
    v_role,
    v_blood_group,
    v_lat,
    v_lng,
    left(v_locality, 100),
    left(v_locality, 250),
    CASE WHEN NEW.raw_user_meta_data->>'preferred_language' = 'ta' THEN 'ta' ELSE 'en' END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent authenticated users from escalating role, account_status, or donation counters via direct UPDATE
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Allow trusted SECURITY DEFINER/postgres mutations when session role is not postgrest client
  IF current_user IN ('authenticated', 'anon') THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.account_status IS DISTINCT FROM OLD.account_status
       OR NEW.total_donations IS DISTINCT FROM OLD.total_donations
       OR NEW.last_donation_date IS DISTINCT FROM OLD.last_donation_date THEN
      RAISE EXCEPTION 'Cannot modify privileged profile fields directly' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blood_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- PROFILES: Strictly private! Only self or coordinator can SELECT.
-- Donors/Requesters NEVER read another user's phone or email directly.
DROP POLICY IF EXISTS profiles_select_self_or_coord ON public.profiles;
CREATE POLICY profiles_select_self_or_coord ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR public.is_coordinator()
  );

DROP POLICY IF EXISTS profiles_update_self ON public.profiles;
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) AND account_status = 'active')
  WITH CHECK (id = (SELECT auth.uid()) AND account_status = 'active');

CREATE OR REPLACE FUNCTION public.is_request_owner(p_request_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blood_requests
    WHERE id = p_request_id
      AND requester_id = (SELECT auth.uid())
  );
$$;

-- BLOOD_REQUESTS: No direct client INSERT/UPDATE/DELETE (all via RPCs).
DROP POLICY IF EXISTS blood_requests_select_scoped ON public.blood_requests;
CREATE POLICY blood_requests_select_scoped ON public.blood_requests
  FOR SELECT TO authenticated
  USING (
    requester_id = (SELECT auth.uid())
    OR accepted_donor_id = (SELECT auth.uid())
    OR public.is_coordinator()
    OR (
      public.is_active_donor()
      AND status = 'open'
      AND expires_at > now()
    )
  );

-- REQUEST_MATCHES: Visible to matched donor, request owner, or coordinator (zero circular recursion).
DROP POLICY IF EXISTS request_matches_select_scoped ON public.request_matches;
CREATE POLICY request_matches_select_scoped ON public.request_matches
  FOR SELECT TO authenticated
  USING (
    donor_id = (SELECT auth.uid())
    OR public.is_coordinator()
    OR public.is_request_owner(request_id)
  );

-- DONATIONS: Visible only to donor, requester, or coordinator.
DROP POLICY IF EXISTS donations_select_participants ON public.donations;
CREATE POLICY donations_select_participants ON public.donations
  FOR SELECT TO authenticated
  USING (
    donor_id = (SELECT auth.uid())
    OR requester_id = (SELECT auth.uid())
    OR public.is_coordinator()
  );

-- NOTIFICATIONS: Visible and updatable (read state) only by recipient.
DROP POLICY IF EXISTS notifications_select_own ON public.notifications;
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING (recipient_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;
CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_id = (SELECT auth.uid()))
  WITH CHECK (recipient_id = (SELECT auth.uid()));

-- Explicit base privileges for anon/authenticated (defense in depth)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (
  full_name, phone, blood_group, lat, lng, address, locality,
  is_available, organization_name, preferred_language
) ON public.profiles TO authenticated;
GRANT SELECT ON public.blood_requests TO authenticated;
GRANT SELECT ON public.request_matches TO authenticated;
GRANT SELECT ON public.donations TO authenticated;
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (is_read, read_at) ON public.notifications TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. TRANSACTIONAL & SECURITY DEFINER RPCs
-- ----------------------------------------------------------------------------

-- 7.1 Create blood request, enforce rate limit, rank & notify eligible donors
CREATE OR REPLACE FUNCTION public.create_blood_request_and_match(
  p_blood_group public.blood_group_type,
  p_units_needed integer,
  p_urgency public.urgency_level,
  p_compatibility_mode public.compatibility_mode_type,
  p_lat double precision,
  p_lng double precision,
  p_locality text,
  p_hospital_name text DEFAULT '',
  p_address text DEFAULT '',
  p_search_radius_km integer DEFAULT 15,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_profile public.profiles%ROWTYPE;
  v_open_count integer;
  v_recent_count integer;
  v_expiry_interval interval;
  v_request public.blood_requests%ROWTYPE;
  v_matched_count integer := 0;
  v_matches jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR v_profile.account_status <> 'active' THEN
    RAISE EXCEPTION 'Active user profile required' USING ERRCODE = '42501';
  END IF;
  IF v_profile.role NOT IN ('requester', 'coordinator') THEN
    RAISE EXCEPTION 'Only requesters or coordinators can create blood requests' USING ERRCODE = '42501';
  END IF;

  -- Input validation
  IF p_units_needed < 1 OR p_units_needed > 10 THEN
    RAISE EXCEPTION 'units_needed must be between 1 and 10' USING ERRCODE = '22023';
  END IF;
  IF p_search_radius_km < 1 OR p_search_radius_km > 50 THEN
    RAISE EXCEPTION 'search_radius_km must be between 1 and 50' USING ERRCODE = '22023';
  END IF;
  IF p_lat < -90 OR p_lat > 90 OR p_lng < -180 OR p_lng > 180 THEN
    RAISE EXCEPTION 'Invalid coordinates' USING ERRCODE = '22023';
  END IF;
  IF char_length(trim(COALESCE(p_locality, ''))) < 2 THEN
    RAISE EXCEPTION 'Locality must be at least 2 characters' USING ERRCODE = '22023';
  END IF;

  -- Rate limiting: max 3 concurrent open requests and max 5 created in 15 min
  IF v_profile.role <> 'coordinator' THEN
    SELECT count(*) INTO v_open_count
    FROM public.blood_requests
    WHERE requester_id = v_uid AND status = 'open' AND expires_at > now();

    IF v_open_count >= 3 THEN
      RAISE EXCEPTION 'Rate limit: maximum 3 active open requests allowed at once' USING ERRCODE = 'P0001';
    END IF;

    SELECT count(*) INTO v_recent_count
    FROM public.blood_requests
    WHERE requester_id = v_uid AND created_at > (now() - interval '15 minutes');

    IF v_recent_count >= 5 THEN
      RAISE EXCEPTION 'Rate limit: please wait before creating another request' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  v_expiry_interval := CASE p_urgency
    WHEN 'critical' THEN interval '30 minutes'
    WHEN 'urgent' THEN interval '45 minutes'
    ELSE interval '60 minutes'
  END;

  INSERT INTO public.blood_requests (
    requester_id, blood_group, units_needed, urgency, compatibility_mode,
    lat, lng, locality, hospital_name, address, search_radius_km, notes, expires_at
  )
  VALUES (
    v_uid,
    p_blood_group,
    p_units_needed,
    p_urgency,
    p_compatibility_mode,
    p_lat,
    p_lng,
    left(COALESCE(NULLIF(trim(p_locality), ''), 'Tiruchirappalli'), 100),
    left(COALESCE(trim(p_hospital_name), ''), 150),
    left(COALESCE(trim(p_address), ''), 250),
    p_search_radius_km,
    left(COALESCE(trim(p_notes), ''), 500),
    now() + v_expiry_interval
  )
  RETURNING * INTO v_request;

  -- Rank eligible donors: compatibility + distance + >=90-day gap
  WITH ranked_donors AS (
    SELECT
      p.id AS donor_id,
      split_part(p.full_name, ' ', 1) AS display_name,
      p.blood_group,
      p.locality,
      p.total_donations,
      public.is_blood_compatible(p.blood_group, p_blood_group, p_compatibility_mode) AS compat_rank,
      round(public.haversine_km(p_lat, p_lng, p.lat, p.lng)::numeric, 2) AS dist_km
    FROM public.profiles p
    WHERE p.role = 'donor'
      AND p.account_status = 'active'
      AND p.is_available = true
      AND p.id <> v_uid
      AND p.lat IS NOT NULL
      AND p.lng IS NOT NULL
      AND public.is_donor_eligible(p.last_donation_date)
      AND public.is_blood_compatible(p.blood_group, p_blood_group, p_compatibility_mode) > 0
      AND public.haversine_km(p_lat, p_lng, p.lat, p.lng) <= p_search_radius_km
    ORDER BY
      CASE WHEN p_compatibility_mode = 'compatible' THEN 1
           ELSE public.is_blood_compatible(p.blood_group, p_blood_group, p_compatibility_mode)
      END ASC,
      public.haversine_km(p_lat, p_lng, p.lat, p.lng) ASC,
      p.total_donations DESC
    LIMIT 25
  ),
  inserted_matches AS (
    INSERT INTO public.request_matches (request_id, donor_id, compatibility_rank, distance_km, match_score)
    SELECT
      v_request.id,
      rd.donor_id,
      rd.compat_rank,
      rd.dist_km,
      round(((rd.compat_rank - 1) * 100.0 + rd.dist_km)::numeric, 2)
    FROM ranked_donors rd
    RETURNING donor_id, compatibility_rank, distance_km, match_score
  ),
  inserted_notifications AS (
    INSERT INTO public.notifications (recipient_id, type, title, message, payload, is_urgent)
    SELECT
      rd.donor_id,
      'blood_request',
      upper(p_urgency::text) || ': ' || p_blood_group::text || ' Blood Needed',
      p_units_needed || ' unit(s) needed near ' || v_request.locality ||
        CASE WHEN v_request.hospital_name <> '' THEN ' (' || v_request.hospital_name || ')' ELSE '' END ||
        ' — ' || rd.dist_km || ' km away.',
      jsonb_build_object(
        'request_id', v_request.id,
        'blood_group', p_blood_group,
        'urgency', p_urgency,
        'units_needed', p_units_needed,
        'locality', v_request.locality,
        'hospital_name', v_request.hospital_name,
        'distance_km', rd.dist_km
      ),
      (p_urgency = 'critical')
    FROM ranked_donors rd
    RETURNING id
  )
  SELECT
    count(*),
    COALESCE(jsonb_agg(
      jsonb_build_object(
        'donor_id', rd.donor_id,
        'display_name', rd.display_name,
        'blood_group', rd.blood_group,
        'locality', rd.locality,
        'distance_km', rd.dist_km,
        'compatibility_rank', rd.compat_rank,
        'total_donations', rd.total_donations
      ) ORDER BY
        CASE WHEN p_compatibility_mode = 'compatible' THEN 1 ELSE rd.compat_rank END ASC,
        rd.dist_km ASC
    ), '[]'::jsonb)
  INTO v_matched_count, v_matches
  FROM ranked_donors rd
  JOIN inserted_matches im ON im.donor_id = rd.donor_id;

  RETURN jsonb_build_object(
    'request', to_jsonb(v_request),
    'matched_count', v_matched_count,
    'matches', v_matches
  );
END;
$$;

-- 7.2 Atomic one-winner donor acceptance ("I can donate")
CREATE OR REPLACE FUNCTION public.accept_blood_request(p_request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_donor public.profiles%ROWTYPE;
  v_request public.blood_requests%ROWTYPE;
  v_donation_id uuid;
  v_compat integer;
  v_recent_accepts integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_donor FROM public.profiles p WHERE p.id = v_uid;
  IF NOT FOUND OR v_donor.account_status <> 'active' OR v_donor.role <> 'donor' THEN
    RAISE EXCEPTION 'Only active donors can accept requests' USING ERRCODE = '42501';
  END IF;

  -- Donor acceptance rate limit: max 5 accepted matches in 15 minutes
  SELECT count(*) INTO v_recent_accepts
  FROM public.request_matches
  WHERE donor_id = v_uid
    AND response = 'accepted'
    AND responded_at > (now() - interval '15 minutes');
  IF v_recent_accepts >= 5 THEN
    RAISE EXCEPTION 'Rate limit: too many acceptances in a short window' USING ERRCODE = 'P0001';
  END IF;

  IF NOT v_donor.is_available THEN
    RAISE EXCEPTION 'Enable your donor availability before accepting a request' USING ERRCODE = 'P0001';
  END IF;

  IF NOT public.is_donor_eligible(v_donor.last_donation_date) THEN
    RAISE EXCEPTION '90-day donation cooldown period is still active' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_request FROM public.blood_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Blood request not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_request.requester_id = v_uid THEN
    RAISE EXCEPTION 'Cannot accept your own request' USING ERRCODE = '42501';
  END IF;

  v_compat := public.is_blood_compatible(v_donor.blood_group, v_request.blood_group, v_request.compatibility_mode);
  IF v_compat = 0 THEN
    RAISE EXCEPTION 'Your blood group (%) is not compatible with this request (%)', v_donor.blood_group, v_request.blood_group USING ERRCODE = 'P0001';
  END IF;

  -- Atomic single-winner lock
  UPDATE public.blood_requests
  SET status = 'matched',
      accepted_donor_id = v_uid,
      matched_at = now()
  WHERE id = p_request_id
    AND status = 'open'
    AND expires_at > now()
  RETURNING * INTO v_request;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request is already matched, closed, or expired' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.request_matches (request_id, donor_id, compatibility_rank, distance_km, match_score, response, responded_at)
  VALUES (
    p_request_id,
    v_uid,
    v_compat,
    round(COALESCE(public.haversine_km(v_request.lat, v_request.lng, v_donor.lat, v_donor.lng), 0)::numeric, 2),
    0,
    'accepted',
    now()
  )
  ON CONFLICT (request_id, donor_id)
  DO UPDATE SET response = 'accepted', responded_at = now();

  INSERT INTO public.donations (request_id, donor_id, requester_id, blood_group, status)
  VALUES (p_request_id, v_uid, v_request.requester_id, v_request.blood_group, 'scheduled')
  RETURNING id INTO v_donation_id;

  INSERT INTO public.notifications (recipient_id, type, title, message, payload, is_urgent)
  VALUES (
    v_request.requester_id,
    'request_matched',
    'Donor Matched!',
    split_part(v_donor.full_name, ' ', 1) || ' (' || v_donor.blood_group::text || ') accepted your ' || v_request.blood_group::text || ' request. Contact is now unlocked.',
    jsonb_build_object('request_id', p_request_id, 'donation_id', v_donation_id, 'donor_id', v_uid),
    true
  );

  RETURN jsonb_build_object(
    'request', to_jsonb(v_request),
    'donation_id', v_donation_id
  );
END;
$$;

-- 7.3 Strictly validated request state machine transitions
CREATE OR REPLACE FUNCTION public.transition_request_status(
  p_request_id uuid,
  p_new_status public.request_status_type
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_actor public.profiles%ROWTYPE;
  v_req public.blood_requests%ROWTYPE;
  v_is_coord boolean;
  v_is_requester boolean;
  v_is_donor boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_actor FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR v_actor.account_status <> 'active' THEN
    RAISE EXCEPTION 'Active user required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_req FROM public.blood_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Blood request not found' USING ERRCODE = 'P0002';
  END IF;

  v_is_coord := (v_actor.role = 'coordinator');
  v_is_requester := (v_req.requester_id = v_uid);
  v_is_donor := (v_req.accepted_donor_id = v_uid);

  IF NOT (v_is_coord OR v_is_requester OR v_is_donor) THEN
    RAISE EXCEPTION 'Not authorized to modify this request' USING ERRCODE = '42501';
  END IF;

  -- Validate allowed state transitions
  IF v_req.status IN ('fulfilled', 'expired', 'cancelled') THEN
    RAISE EXCEPTION 'Cannot transition from terminal status %', v_req.status USING ERRCODE = 'P0001';
  END IF;

  IF p_new_status = 'cancelled' THEN
    IF NOT (v_is_requester OR v_is_coord) THEN
      RAISE EXCEPTION 'Only requester or coordinator can cancel a request' USING ERRCODE = '42501';
    END IF;
    IF v_req.status NOT IN ('open', 'matched') THEN
      RAISE EXCEPTION 'Only open or matched requests can be cancelled' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.blood_requests SET status = 'cancelled' WHERE id = p_request_id RETURNING * INTO v_req;
    UPDATE public.donations SET status = 'cancelled' WHERE request_id = p_request_id AND status <> 'completed';

    IF v_req.accepted_donor_id IS NOT NULL THEN
      INSERT INTO public.notifications (recipient_id, type, title, message, payload)
      VALUES (
        v_req.accepted_donor_id,
        'request_cancelled',
        'Request Cancelled',
        'The blood request for ' || v_req.blood_group::text || ' in ' || v_req.locality || ' has been cancelled.',
        jsonb_build_object('request_id', p_request_id)
      );
    END IF;

  ELSIF p_new_status = 'in_progress' THEN
    IF v_req.status <> 'matched' THEN
      RAISE EXCEPTION 'Only matched requests can move to in_progress' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.blood_requests SET status = 'in_progress' WHERE id = p_request_id RETURNING * INTO v_req;
    UPDATE public.donations SET status = 'in_progress' WHERE request_id = p_request_id;

    INSERT INTO public.notifications (recipient_id, type, title, message, payload)
    VALUES (
      v_req.requester_id,
      'request_in_progress',
      'Donor En Route',
      'Your matched donor is on the way for the ' || v_req.blood_group::text || ' request.',
      jsonb_build_object('request_id', p_request_id)
    );

  ELSIF p_new_status = 'fulfilled' THEN
    IF NOT (v_is_requester OR v_is_coord) THEN
      RAISE EXCEPTION 'Only requester or coordinator can confirm fulfillment' USING ERRCODE = '42501';
    END IF;
    IF v_req.status NOT IN ('matched', 'in_progress') OR v_req.accepted_donor_id IS NULL THEN
      RAISE EXCEPTION 'Only matched or in-progress requests with a donor can be fulfilled' USING ERRCODE = 'P0001';
    END IF;

    UPDATE public.blood_requests
    SET status = 'fulfilled', fulfilled_at = now()
    WHERE id = p_request_id
    RETURNING * INTO v_req;

    UPDATE public.donations
    SET status = 'completed', completed_at = now()
    WHERE request_id = p_request_id;

    -- Increment donor count and start 90-day cooldown
    UPDATE public.profiles
    SET total_donations = total_donations + 1,
        last_donation_date = now()
    WHERE id = v_req.accepted_donor_id;

    INSERT INTO public.notifications (recipient_id, type, title, message, payload)
    VALUES (
      v_req.accepted_donor_id,
      'request_fulfilled',
      'Donation Fulfilled — Thank You!',
      'Your ' || v_req.blood_group::text || ' donation has been confirmed fulfilled. 90-day recovery cooldown started.',
      jsonb_build_object('request_id', p_request_id)
    );

  ELSE
    RAISE EXCEPTION 'Invalid target status transition: % -> %', v_req.status, p_new_status USING ERRCODE = 'P0001';
  END IF;

  RETURN to_jsonb(v_req);
END;
$$;

-- 7.4 Reveal phone/contact ONLY to the matched pair (or coordinator) after acceptance
CREATE OR REPLACE FUNCTION public.get_matched_contact(p_request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_req public.blood_requests%ROWTYPE;
  v_requester public.profiles%ROWTYPE;
  v_donor public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_req FROM public.blood_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_req.status NOT IN ('matched', 'in_progress', 'fulfilled') OR v_req.accepted_donor_id IS NULL THEN
    RAISE EXCEPTION 'Contact details are locked until a donor accepts this request' USING ERRCODE = '42501';
  END IF;

  IF NOT (v_uid = v_req.requester_id OR v_uid = v_req.accepted_donor_id OR public.is_coordinator()) THEN
    RAISE EXCEPTION 'Not authorized to view matched contact details' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_requester FROM public.profiles WHERE id = v_req.requester_id;
  SELECT * INTO v_donor FROM public.profiles WHERE id = v_req.accepted_donor_id;

  RETURN jsonb_build_object(
    'request_id', v_req.id,
    'status', v_req.status,
    'hospital_name', v_req.hospital_name,
    'locality', v_req.locality,
    'address', v_req.address,
    'requester_name', v_requester.full_name,
    'requester_phone', v_requester.phone,
    'donor_name', v_donor.full_name,
    'donor_phone', v_donor.phone,
    'donor_blood_group', v_donor.blood_group
  );
END;
$$;

-- 7.5 Safe ranked match list for requester / coordinator (NO phone/email)
CREATE OR REPLACE FUNCTION public.get_request_matches(p_request_id uuid)
RETURNS TABLE (
  donor_id uuid,
  display_name text,
  blood_group public.blood_group_type,
  locality text,
  distance_km numeric,
  compatibility_rank integer,
  response public.match_response_type,
  total_donations integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_req public.blood_requests%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_req FROM public.blood_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found' USING ERRCODE = 'P0002';
  END IF;

  IF NOT (v_req.requester_id = v_uid OR public.is_coordinator()) THEN
    RAISE EXCEPTION 'Not authorized to view request matches' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    rm.donor_id,
    split_part(p.full_name, ' ', 1) AS display_name,
    p.blood_group,
    p.locality,
    rm.distance_km,
    rm.compatibility_rank,
    rm.response,
    p.total_donations
  FROM public.request_matches rm
  JOIN public.profiles p ON p.id = rm.donor_id
  WHERE rm.request_id = p_request_id
  ORDER BY rm.match_score ASC;
END;
$$;

-- 7.6 Donor action feed (ranked compatible open requests + own matched/active)
CREATE OR REPLACE FUNCTION public.get_donor_feed()
RETURNS TABLE (
  id uuid,
  blood_group public.blood_group_type,
  units_needed integer,
  urgency public.urgency_level,
  compatibility_mode public.compatibility_mode_type,
  status public.request_status_type,
  locality text,
  hospital_name text,
  notes text,
  expires_at timestamptz,
  created_at timestamptz,
  distance_km numeric,
  compatibility_rank integer,
  is_assigned_to_me boolean,
  requester_first_name text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_donor public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_donor FROM public.profiles p WHERE p.id = v_uid;
  IF NOT FOUND OR v_donor.role <> 'donor' OR v_donor.account_status <> 'active' THEN
    RAISE EXCEPTION 'Active donor profile required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    br.id,
    br.blood_group,
    br.units_needed,
    br.urgency,
    br.compatibility_mode,
    br.status,
    br.locality,
    br.hospital_name,
    br.notes,
    br.expires_at,
    br.created_at,
    round(COALESCE(public.haversine_km(br.lat, br.lng, v_donor.lat, v_donor.lng), 0)::numeric, 2) AS distance_km,
    public.is_blood_compatible(v_donor.blood_group, br.blood_group, br.compatibility_mode) AS compatibility_rank,
    (br.accepted_donor_id = v_uid) AS is_assigned_to_me,
    split_part(req_p.full_name, ' ', 1) AS requester_first_name
  FROM public.blood_requests br
  JOIN public.profiles req_p ON req_p.id = br.requester_id
  WHERE br.requester_id <> v_uid
    AND (
      br.accepted_donor_id = v_uid
      OR (
        br.status = 'open'
        AND br.expires_at > now()
        AND public.is_blood_compatible(v_donor.blood_group, br.blood_group, br.compatibility_mode) > 0
        AND (
          v_donor.lat IS NULL
          OR v_donor.lng IS NULL
          OR public.haversine_km(br.lat, br.lng, v_donor.lat, v_donor.lng) <= br.search_radius_km
        )
      )
    )
  ORDER BY
    (br.accepted_donor_id = v_uid) DESC,
    CASE br.urgency WHEN 'critical' THEN 1 WHEN 'urgent' THEN 2 ELSE 3 END ASC,
    public.is_blood_compatible(v_donor.blood_group, br.blood_group, br.compatibility_mode) ASC,
    round(COALESCE(public.haversine_km(br.lat, br.lng, v_donor.lat, v_donor.lng), 0)::numeric, 2) ASC;
END;
$$;

-- 7.7 Coordinator metrics & manual expiry sweep (replaces pg_cron for MVP)
CREATE OR REPLACE FUNCTION public.get_coordinator_metrics()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.is_coordinator() THEN
    RAISE EXCEPTION 'Coordinator role required' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'open_requests', count(*) FILTER (WHERE status = 'open' AND expires_at > now()),
    'unmatched_critical', count(*) FILTER (WHERE status = 'open' AND expires_at > now() AND urgency = 'critical'),
    'unmatched_urgent', count(*) FILTER (WHERE status = 'open' AND expires_at > now() AND urgency = 'urgent'),
    'matched_requests', count(*) FILTER (WHERE status IN ('matched', 'in_progress')),
    'fulfilled_requests', count(*) FILTER (WHERE status = 'fulfilled'),
    'expired_pending_sweep', count(*) FILTER (WHERE status = 'open' AND expires_at <= now()),
    'avg_response_minutes', COALESCE(
      round(avg(EXTRACT(EPOCH FROM (matched_at - created_at)) / 60.0) FILTER (WHERE matched_at IS NOT NULL)::numeric, 1),
      0
    ),
    'eligible_donors', (
      SELECT count(*) FROM public.profiles
      WHERE role = 'donor' AND account_status = 'active' AND is_available = true
        AND public.is_donor_eligible(last_donation_date)
    ),
    'total_donors', (SELECT count(*) FROM public.profiles WHERE role = 'donor' AND account_status = 'active')
  )
  INTO v_result
  FROM public.blood_requests;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.expire_stale_requests()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired_count integer := 0;
BEGIN
  IF NOT public.is_coordinator() THEN
    RAISE EXCEPTION 'Coordinator role required' USING ERRCODE = '42501';
  END IF;

  WITH expired AS (
    UPDATE public.blood_requests
    SET status = 'expired'
    WHERE status = 'open' AND expires_at <= now()
    RETURNING id, requester_id, blood_group, locality
  ),
  notify AS (
    INSERT INTO public.notifications (recipient_id, type, title, message, payload)
    SELECT
      e.requester_id,
      'request_expired',
      'Blood Request Expired',
      'Your ' || e.blood_group::text || ' request in ' || e.locality || ' expired without a match. You can raise a new request anytime.',
      jsonb_build_object('request_id', e.id)
    FROM expired e
  )
  SELECT count(*) INTO v_expired_count FROM expired;

  RETURN v_expired_count;
END;
$$;

-- 7.8 Public anonymized Ward Board summary (zero PII; for Landing live board)
CREATE OR REPLACE FUNCTION public.get_public_ward_board(p_limit integer DEFAULT 6)
RETURNS TABLE (
  id uuid,
  blood_group public.blood_group_type,
  units_needed integer,
  urgency public.urgency_level,
  status public.request_status_type,
  locality text,
  hospital_name text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    br.id,
    br.blood_group,
    br.units_needed,
    br.urgency,
    br.status,
    br.locality,
    br.hospital_name,
    br.created_at
  FROM public.blood_requests br
  WHERE br.status IN ('open', 'matched', 'in_progress')
    AND br.expires_at > now()
  ORDER BY
    CASE br.urgency WHEN 'critical' THEN 1 WHEN 'urgent' THEN 2 ELSE 3 END ASC,
    br.created_at DESC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 6), 12));
$$;

-- 7.9 Aggregate eligible donor counts by distance band (zero PII; for /request live preview)
CREATE OR REPLACE FUNCTION public.get_eligible_donor_preview(
  p_blood_group public.blood_group_type,
  p_compatibility_mode public.compatibility_mode_type DEFAULT 'priority',
  p_lat double precision DEFAULT 10.8169,
  p_lng double precision DEFAULT 78.6889
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'within_5km', count(*) FILTER (WHERE dist_km <= 5),
    'band_5_10km', count(*) FILTER (WHERE dist_km > 5 AND dist_km <= 10),
    'band_10_25km', count(*) FILTER (WHERE dist_km > 10 AND dist_km <= 25)
  )
  INTO v_result
  FROM (
    SELECT public.haversine_km(p_lat, p_lng, d.lat, d.lng) AS dist_km
    FROM public.profiles d
    WHERE d.role = 'donor'
      AND d.account_status = 'active'
      AND d.is_available = true
      AND d.id <> v_uid
      AND d.lat IS NOT NULL
      AND d.lng IS NOT NULL
      AND public.is_donor_eligible(d.last_donation_date)
      AND public.is_blood_compatible(d.blood_group, p_blood_group, p_compatibility_mode) > 0
  ) ranked;

  RETURN v_result;
END;
$$;

-- 7.10 Coordinator manual assignment of a ranked compatible donor
CREATE OR REPLACE FUNCTION public.coordinator_assign_donor(
  p_request_id uuid,
  p_donor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_donor public.profiles%ROWTYPE;
  v_request public.blood_requests%ROWTYPE;
  v_compat integer;
  v_donation_id uuid;
BEGIN
  IF v_uid IS NULL OR NOT public.is_coordinator() THEN
    RAISE EXCEPTION 'Coordinator role required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_donor FROM public.profiles p WHERE p.id = p_donor_id;
  IF NOT FOUND OR v_donor.role <> 'donor' OR v_donor.account_status <> 'active' THEN
    RAISE EXCEPTION 'Active donor profile required' USING ERRCODE = 'P0002';
  END IF;

  IF NOT v_donor.is_available OR NOT public.is_donor_eligible(v_donor.last_donation_date) THEN
    RAISE EXCEPTION 'Selected donor is currently unavailable or in 90-day cooldown' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_request FROM public.blood_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Blood request not found' USING ERRCODE = 'P0002';
  END IF;

  v_compat := public.is_blood_compatible(v_donor.blood_group, v_request.blood_group, v_request.compatibility_mode);
  IF v_compat = 0 THEN
    RAISE EXCEPTION 'Donor blood group is incompatible with request' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.blood_requests
  SET status = 'matched',
      accepted_donor_id = p_donor_id,
      matched_at = now()
  WHERE id = p_request_id
    AND status = 'open'
    AND expires_at > now()
  RETURNING * INTO v_request;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request is already matched, closed, or expired' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.request_matches (request_id, donor_id, compatibility_rank, distance_km, match_score, response, responded_at)
  VALUES (
    p_request_id,
    p_donor_id,
    v_compat,
    round(COALESCE(public.haversine_km(v_request.lat, v_request.lng, v_donor.lat, v_donor.lng), 0)::numeric, 2),
    0,
    'accepted',
    now()
  )
  ON CONFLICT (request_id, donor_id)
  DO UPDATE SET response = 'accepted', responded_at = now();

  INSERT INTO public.donations (request_id, donor_id, requester_id, blood_group, status)
  VALUES (p_request_id, p_donor_id, v_request.requester_id, v_request.blood_group, 'scheduled')
  RETURNING id INTO v_donation_id;

  INSERT INTO public.notifications (recipient_id, type, title, message, payload, is_urgent)
  VALUES
    (
      v_request.requester_id,
      'request_matched',
      'Donor Assigned',
      split_part(v_donor.full_name, ' ', 1) || ' (' || v_donor.blood_group::text || ') was assigned to your ' || v_request.blood_group::text || ' request.',
      jsonb_build_object('request_id', p_request_id, 'donation_id', v_donation_id, 'donor_id', p_donor_id),
      true
    ),
    (
      p_donor_id,
      'request_matched',
      'Assigned to Blood Request',
      'Coordinator assigned you to a ' || v_request.blood_group::text || ' request in ' || v_request.locality || '.',
      jsonb_build_object('request_id', p_request_id, 'donation_id', v_donation_id),
      true
    );

  RETURN jsonb_build_object(
    'request', to_jsonb(v_request),
    'donation_id', v_donation_id
  );
END;
$$;

-- Restrict RPC execution to authenticated users (and anon only for anonymized ward board)
REVOKE ALL ON FUNCTION public.get_public_ward_board(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_ward_board(integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_eligible_donor_preview(public.blood_group_type, public.compatibility_mode_type, double precision, double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_eligible_donor_preview(public.blood_group_type, public.compatibility_mode_type, double precision, double precision) TO authenticated;

REVOKE ALL ON FUNCTION public.coordinator_assign_donor(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.coordinator_assign_donor(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.create_blood_request_and_match(public.blood_group_type, integer, public.urgency_level, public.compatibility_mode_type, double precision, double precision, text, text, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_blood_request_and_match(public.blood_group_type, integer, public.urgency_level, public.compatibility_mode_type, double precision, double precision, text, text, text, integer, text) TO authenticated;

REVOKE ALL ON FUNCTION public.accept_blood_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_blood_request(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.transition_request_status(uuid, public.request_status_type) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_request_status(uuid, public.request_status_type) TO authenticated;

REVOKE ALL ON FUNCTION public.get_matched_contact(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_matched_contact(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_request_matches(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_request_matches(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_donor_feed() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_donor_feed() TO authenticated;

REVOKE ALL ON FUNCTION public.get_coordinator_metrics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_coordinator_metrics() TO authenticated;

REVOKE ALL ON FUNCTION public.expire_stale_requests() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.expire_stale_requests() TO authenticated;

-- ----------------------------------------------------------------------------
-- 8. REALTIME PUBLICATION (safe no-op if supabase_realtime does not exist)
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN undefined_object OR duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.blood_requests;
EXCEPTION WHEN undefined_object OR duplicate_object THEN NULL; END $$;
