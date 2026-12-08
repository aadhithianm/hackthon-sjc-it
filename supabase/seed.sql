-- ============================================================================
-- BloodBridge (CODEVERSE '26) — Tiruchirappalli Demo Seed Data
-- ============================================================================
-- Creates:
--   - 3 Primary Demo Logins (password for all demo accounts: BloodBridge@2026)
--       * requester@bloodbridge.in   (Karthik Subramanian — Thillai Nagar)
--       * donor@bloodbridge.in       (Kavitha Sundaram — O+, Srirangam, eligible)
--       * coordinator@bloodbridge.in (Dr. Aravindhan Natarajan — MGMGH Puthur)
--   - 1 Additional Requester & 17 Additional Tiruchirappalli Donors across
--     wards & all 8 ABO/Rh groups (within 5 km, 5-10 km, and 10-25 km bands,
--     including 2 in 90-day cooldown and 2 paused to showcase eligibility checks)
--   - 10 Tiruchirappalli Blood Requests (open critical/urgent/normal, matched,
--     in_progress, fulfilled, and pending-expiry sweep) + matches, donations,
--     and notifications.
-- ============================================================================

DO $$
DECLARE
  v_pass text := crypt('BloodBridge@2026', gen_salt('bf'));

  -- Requesters & Coordinator
  u_req_demo   uuid := '11111111-1111-4111-8111-111111111101';
  u_req_2      uuid := '11111111-1111-4111-8111-111111111102';
  u_req_3      uuid := '11111111-1111-4111-8111-111111111103';
  u_coord_demo uuid := '22222222-2222-4222-8222-222222222201';

  -- Donors (18 total across all 8 ABO/Rh groups & Trichy wards)
  u_don_demo   uuid := '33333333-3333-4333-8333-333333333301';
  u_don_2      uuid := '33333333-3333-4333-8333-333333333302';
  u_don_3      uuid := '33333333-3333-4333-8333-333333333303';
  u_don_4      uuid := '33333333-3333-4333-8333-333333333304';
  u_don_5      uuid := '33333333-3333-4333-8333-333333333305';
  u_don_6      uuid := '33333333-3333-4333-8333-333333333306';
  u_don_7      uuid := '33333333-3333-4333-8333-333333333307';
  u_don_8      uuid := '33333333-3333-4333-8333-333333333308';
  u_don_9      uuid := '33333333-3333-4333-8333-333333333309';
  u_don_10     uuid := '33333333-3333-4333-8333-333333333310';
  u_don_11     uuid := '33333333-3333-4333-8333-333333333311';
  u_don_12     uuid := '33333333-3333-4333-8333-333333333312';
  u_don_13     uuid := '33333333-3333-4333-8333-333333333313';
  u_don_14     uuid := '33333333-3333-4333-8333-333333333314';
  u_don_15     uuid := '33333333-3333-4333-8333-333333333315';
  u_don_16     uuid := '33333333-3333-4333-8333-333333333316';
  u_don_17     uuid := '33333333-3333-4333-8333-333333333317';
  u_don_18     uuid := '33333333-3333-4333-8333-333333333318';

  -- Requests (10 total)
  req_open_crit   uuid := '44444444-4444-4444-8444-444444444401';
  req_open_urg    uuid := '44444444-4444-4444-8444-444444444402';
  req_matched     uuid := '44444444-4444-4444-8444-444444444403';
  req_fulfilled   uuid := '44444444-4444-4444-8444-444444444404';
  req_expired     uuid := '44444444-4444-4444-8444-444444444405';
  req_open_crit_2 uuid := '44444444-4444-4444-8444-444444444406';
  req_open_norm_1 uuid := '44444444-4444-4444-8444-444444444407';
  req_open_urg_2  uuid := '44444444-4444-4444-8444-444444444408';
  req_in_prog     uuid := '44444444-4444-4444-8444-444444444409';
  req_matched_2   uuid := '44444444-4444-4444-8444-444444444410';
BEGIN
  -- 1. Seed auth.users (trigger on_auth_user_created auto-populates public.profiles)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  VALUES
    (u_req_demo, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'requester@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Karthik Subramanian","phone":"9443101001","role":"requester","locality":"Thillai Nagar, Tiruchirappalli","lat":10.8240,"lng":78.6869}'::jsonb,
     now(), now()),

    (u_req_2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'meena.trichy@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Meenakshi Sundaresan","phone":"9443101002","role":"requester","locality":"KK Nagar, Tiruchirappalli","lat":10.7852,"lng":78.6852}'::jsonb,
     now(), now()),

    (u_req_3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'suresh.tennur@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Suresh Kumar V","phone":"9443101003","role":"requester","locality":"Tennur, Tiruchirappalli","lat":10.8169,"lng":78.6889}'::jsonb,
     now(), now()),

    (u_coord_demo, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'coordinator@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Dr. Aravindhan Natarajan","phone":"9443102001","role":"requester","locality":"Puthur, Tiruchirappalli","lat":10.8155,"lng":78.6805}'::jsonb,
     now(), now()),

    -- Primary demo donor (O+, Srirangam, eligible)
    (u_don_demo, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'donor@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Kavitha Sundaram","phone":"9443103001","role":"donor","blood_group":"O+","locality":"Srirangam, Tiruchirappalli","lat":10.8625,"lng":78.6932}'::jsonb,
     now(), now()),

    -- Inner-city & ring Tiruchirappalli donors
    (u_don_2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'selvam.o1@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Selvakumar Mani","phone":"9443103002","role":"donor","blood_group":"O-","locality":"Tennur, Tiruchirappalli","lat":10.8169,"lng":78.6889}'::jsonb,
     now(), now()),

    (u_don_3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'anitha.apos@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Anitha Rajendran","phone":"9443103003","role":"donor","blood_group":"A+","locality":"Cantonment, Tiruchirappalli","lat":10.8020,"lng":78.6860}'::jsonb,
     now(), now()),

    (u_don_4, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'prakash.bpos@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Prakash Velmurugan","phone":"9443103004","role":"donor","blood_group":"B+","locality":"Woraiyur, Tiruchirappalli","lat":10.8245,"lng":78.6745}'::jsonb,
     now(), now()),

    (u_don_5, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'divya.abpos@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Divya Bharathi","phone":"9443103005","role":"donor","blood_group":"AB+","locality":"Golden Rock, Tiruchirappalli","lat":10.7932,"lng":78.7072}'::jsonb,
     now(), now()),

    (u_don_6, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'senthil.aneg@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Senthil Nathan","phone":"9443103006","role":"donor","blood_group":"A-","locality":"Ariyamangalam, Tiruchirappalli","lat":10.8047,"lng":78.7250}'::jsonb,
     now(), now()),

    (u_don_7, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'revathi.bneg@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Revathi Murugan","phone":"9443103007","role":"donor","blood_group":"B-","locality":"BHEL Township, Thiruverumbur","lat":10.7848,"lng":78.7785}'::jsonb,
     now(), now()),

    (u_don_8, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'vignesh.abneg@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Vigneshwaran S","phone":"9443103008","role":"donor","blood_group":"AB-","locality":"Samayapuram, Tiruchirappalli","lat":10.9338,"lng":78.7426}'::jsonb,
     now(), now()),

    -- Cooldown donor #1 (donated 35 days ago -> excluded by 90-day rule)
    (u_don_9, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'mohan.cooldown@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Mohanraj Krishnan","phone":"9443103009","role":"donor","blood_group":"O+","locality":"Thillai Nagar, Tiruchirappalli","lat":10.8255,"lng":78.6875}'::jsonb,
     now(), now()),

    -- Unavailable donor #1 (paused)
    (u_don_10, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'priya.paused@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Priyadharshini K","phone":"9443103010","role":"donor","blood_group":"A+","locality":"KK Nagar, Tiruchirappalli","lat":10.7860,"lng":78.6860}'::jsonb,
     now(), now()),

    -- Additional eligible donors across 0-5 km, 5-10 km, and 10-25 km distance bands
    (u_don_11, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'arun.opos@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Arunkumar Balan","phone":"9443103011","role":"donor","blood_group":"O+","locality":"Puthur, Tiruchirappalli","lat":10.8142,"lng":78.6820}'::jsonb,
     now(), now()),

    (u_don_12, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'deepa.oneg@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Deepa Shanmugam","phone":"9443103012","role":"donor","blood_group":"O-","locality":"Kattur, Tiruchirappalli","lat":10.8058,"lng":78.7385}'::jsonb,
     now(), now()),

    (u_don_13, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'ganesh.bpos@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Ganesh Moorthy","phone":"9443103013","role":"donor","blood_group":"B+","locality":"Edamalaipatti Pudur, Tiruchirappalli","lat":10.7685,"lng":78.6720}'::jsonb,
     now(), now()),

    (u_don_14, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'harini.apos@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Harini Venkat","phone":"9443103014","role":"donor","blood_group":"A+","locality":"Srirangam, Tiruchirappalli","lat":10.8580,"lng":78.6915}'::jsonb,
     now(), now()),

    (u_don_15, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'ilango.opos@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Ilango Perumal","phone":"9443103015","role":"donor","blood_group":"O+","locality":"Lalgudi, Tiruchirappalli","lat":10.8732,"lng":78.8180}'::jsonb,
     now(), now()),

    (u_don_16, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'janani.aneg@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Janani Ramesh","phone":"9443103016","role":"donor","blood_group":"A-","locality":"Thillai Nagar, Tiruchirappalli","lat":10.8228,"lng":78.6848}'::jsonb,
     now(), now()),

    -- Cooldown donor #2 (donated 62 days ago)
    (u_don_17, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'kiran.cooldown@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Kiran Babu","phone":"9443103017","role":"donor","blood_group":"B+","locality":"Golden Rock, Tiruchirappalli","lat":10.7945,"lng":78.7050}'::jsonb,
     now(), now()),

    -- Unavailable donor #2 (paused)
    (u_don_18, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'lakshmi.paused@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Lakshmi Narayanan","phone":"9443103018","role":"donor","blood_group":"O-","locality":"Woraiyur, Tiruchirappalli","lat":10.8260,"lng":78.6762}'::jsonb,
     now(), now())
  ON CONFLICT (id) DO NOTHING;

  -- GoTrue expects empty strings (not NULL) in auth.users token columns when queried at login
  UPDATE auth.users
  SET
    confirmation_token = COALESCE(confirmation_token, ''),
    email_change = COALESCE(email_change, ''),
    email_change_token_new = COALESCE(email_change_token_new, ''),
    recovery_token = COALESCE(recovery_token, '')
  WHERE id IN (
    u_req_demo, u_req_2, u_req_3, u_coord_demo,
    u_don_demo, u_don_2, u_don_3, u_don_4, u_don_5, u_don_6, u_don_7, u_don_8, u_don_9,
    u_don_10, u_don_11, u_don_12, u_don_13, u_don_14, u_don_15, u_don_16, u_don_17, u_don_18
  );

  -- Ensure auth.identities exist for Supabase password login
  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  SELECT
    u.id,
    u.id,
    u.email,
    jsonb_build_object('sub', u.id::text, 'email', u.email),
    'email',
    now(),
    now(),
    now()
  FROM auth.users u
  WHERE u.id IN (
    u_req_demo, u_req_2, u_req_3, u_coord_demo,
    u_don_demo, u_don_2, u_don_3, u_don_4, u_don_5, u_don_6, u_don_7, u_don_8, u_don_9,
    u_don_10, u_don_11, u_don_12, u_don_13, u_don_14, u_don_15, u_don_16, u_don_17, u_don_18
  )
  ON CONFLICT DO NOTHING;

  -- Promote coordinator (role clamped during auth.users insert, promoted explicitly here as DB owner)
  UPDATE public.profiles
  SET role = 'coordinator',
      organization_name = 'MGMGH Blood Bank, Tiruchirappalli'
  WHERE id = u_coord_demo;

  -- Set realistic donation history & cooldown states
  UPDATE public.profiles SET total_donations = 6,  last_donation_date = now() - interval '120 days' WHERE id = u_don_demo;
  UPDATE public.profiles SET total_donations = 14, last_donation_date = now() - interval '150 days' WHERE id = u_don_2;
  UPDATE public.profiles SET total_donations = 4,  last_donation_date = now() - interval '110 days' WHERE id = u_don_3;
  UPDATE public.profiles SET total_donations = 7,  last_donation_date = now() - interval '95 days'  WHERE id = u_don_4;
  UPDATE public.profiles SET total_donations = 2,  last_donation_date = now() - interval '200 days' WHERE id = u_don_5;
  UPDATE public.profiles SET total_donations = 9,  last_donation_date = now() - interval '105 days' WHERE id = u_don_6;
  UPDATE public.profiles SET total_donations = 5,  last_donation_date = NULL WHERE id = u_don_7;
  UPDATE public.profiles SET total_donations = 3,  last_donation_date = now() - interval '180 days' WHERE id = u_don_8;
  UPDATE public.profiles SET total_donations = 8,  last_donation_date = now() - interval '35 days'  WHERE id = u_don_9;   -- Cooldown
  UPDATE public.profiles SET total_donations = 3,  is_available = false WHERE id = u_don_10; -- Paused
  UPDATE public.profiles SET total_donations = 5,  last_donation_date = now() - interval '140 days' WHERE id = u_don_11;
  UPDATE public.profiles SET total_donations = 11, last_donation_date = now() - interval '165 days' WHERE id = u_don_12;
  UPDATE public.profiles SET total_donations = 3,  last_donation_date = now() - interval '130 days' WHERE id = u_don_13;
  UPDATE public.profiles SET total_donations = 2,  last_donation_date = NULL WHERE id = u_don_14;
  UPDATE public.profiles SET total_donations = 7,  last_donation_date = now() - interval '195 days' WHERE id = u_don_15;
  UPDATE public.profiles SET total_donations = 4,  last_donation_date = now() - interval '112 days' WHERE id = u_don_16;
  UPDATE public.profiles SET total_donations = 6,  last_donation_date = now() - interval '62 days'  WHERE id = u_don_17; -- Cooldown
  UPDATE public.profiles SET total_donations = 9,  last_donation_date = now() - interval '210 days', is_available = false WHERE id = u_don_18; -- Paused

  -- 2. Seed Tiruchirappalli Blood Requests (10 total)
  INSERT INTO public.blood_requests (
    id, requester_id, blood_group, units_needed, urgency, compatibility_mode, status,
    lat, lng, locality, hospital_name, address, search_radius_km, notes,
    accepted_donor_id, matched_at, fulfilled_at, expires_at, created_at
  )
  VALUES
    -- Open CRITICAL #1 (Kauvery Hospital Tennur — O+)
    (req_open_crit, u_req_demo, 'O+', 2, 'critical', 'priority', 'open',
     10.8169, 78.6889, 'Tennur, Tiruchirappalli', 'Kauvery Hospital Tennur', 'Link Road, Tennur, Tiruchirappalli 620017',
     15, 'Emergency trauma surgery in ICU Ward 3. Family waiting at blood bank counter.',
     NULL, NULL, NULL, now() + interval '6 hours', now() - interval '8 minutes'),

    -- Open CRITICAL #2 (MGMGH Puthur — O-)
    (req_open_crit_2, u_req_3, 'O-', 2, 'critical', 'exact', 'open',
     10.8155, 78.6805, 'Puthur, Tiruchirappalli', 'MGMGH Blood Bank', 'Mahatma Gandhi Memorial Govt Hospital, Puthur, Tiruchirappalli',
     20, 'Obstetric hemorrhage in Labor Ward 2. Exact O- packed cells required.',
     NULL, NULL, NULL, now() + interval '5 hours', now() - interval '5 minutes'),

    -- Open URGENT #1 (Apollo Speciality Hospital, Thillai Nagar — A+)
    (req_open_urg, u_req_2, 'A+', 1, 'urgent', 'priority', 'open',
     10.8240, 78.6869, 'Thillai Nagar, Tiruchirappalli', 'Apollo Speciality Hospital', 'Thillai Nagar Main Rd, Tiruchirappalli',
     20, 'Scheduled cardiac procedure tomorrow morning; cross-match needed today.',
     NULL, NULL, NULL, now() + interval '8 hours', now() - interval '14 minutes'),

    -- Open URGENT #2 (Srirangam Govt Hospital — A-)
    (req_open_urg_2, u_req_3, 'A-', 2, 'urgent', 'priority', 'open',
     10.8625, 78.6932, 'Srirangam, Tiruchirappalli', 'Srirangam Govt Hospital', 'Gandhi Road, Srirangam, Tiruchirappalli',
     15, 'Orthopedic surgical standby at Ward 4.',
     NULL, NULL, NULL, now() + interval '7 hours', now() - interval '22 minutes'),

    -- Open NORMAL #1 (Frontline Hospital, Cantonment — B+)
    (req_open_norm_1, u_req_demo, 'B+', 1, 'normal', 'priority', 'open',
     10.8020, 78.6860, 'Cantonment, Tiruchirappalli', 'Frontline Hospital', 'Cantonment, Tiruchirappalli',
     15, 'Elective oncology transfusion support.',
     NULL, NULL, NULL, now() + interval '12 hours', now() - interval '35 minutes'),

    -- Matched #1 (MGMGH Puthur — B+ matched with Prakash)
    (req_matched, u_req_demo, 'B+', 1, 'urgent', 'priority', 'matched',
     10.8155, 78.6805, 'Puthur, Tiruchirappalli', 'MGMGH Blood Bank', 'Mahatma Gandhi Memorial Govt Hospital, Puthur, Tiruchirappalli',
     15, 'Post-operative hemoglobin support.',
     u_don_4, now() - interval '19 minutes', NULL, now() + interval '2 hours', now() - interval '25 minutes'),

    -- Matched #2 (BHEL Main Hospital, Thiruverumbur — B- matched with Revathi)
    (req_matched_2, u_req_3, 'B-', 1, 'urgent', 'priority', 'matched',
     10.7848, 78.7785, 'BHEL Township, Thiruverumbur', 'BHEL Main Hospital', 'BHEL Township, Thiruverumbur, Tiruchirappalli',
     20, 'Dialysis unit platelet/whole blood backup.',
     u_don_7, now() - interval '12 minutes', NULL, now() + interval '3 hours', now() - interval '30 minutes'),

    -- In Progress (GVN Riverside Hospital, Woraiyur — AB+ donor en route)
    (req_in_prog, u_req_2, 'AB+', 1, 'urgent', 'compatible', 'in_progress',
     10.8245, 78.6745, 'Woraiyur, Tiruchirappalli', 'GVN Riverside Hospital', 'Woraiyur, Tiruchirappalli',
     15, 'Donor Divya en route to GVN blood bank desk.',
     u_don_5, now() - interval '28 minutes', NULL, now() + interval '2 hours', now() - interval '40 minutes'),

    -- Fulfilled (Cantonment — O- fulfilled by Selvakumar, response time = 7 min)
    (req_fulfilled, u_req_2, 'O-', 1, 'critical', 'exact', 'fulfilled',
     10.8020, 78.6860, 'Cantonment, Tiruchirappalli', 'Frontline Hospital', 'Chathiram / Cantonment Rd, Tiruchirappalli',
     15, 'Maternity emergency — fulfilled safely.',
     u_don_2, now() - interval '4 days' + interval '7 minutes', now() - interval '4 days' + interval '52 minutes',
     now() - interval '4 days' + interval '30 minutes', now() - interval '4 days'),

    -- Stale open request ready for coordinator expire_stale_requests() sweep
    (req_expired, u_req_2, 'AB+', 1, 'normal', 'compatible', 'open',
     10.7852, 78.6852, 'KK Nagar, Tiruchirappalli', 'CSI Mission General Hospital', 'KK Nagar, Tiruchirappalli',
     10, 'Routine transfusion window elapsed.',
     NULL, NULL, NULL, now() - interval '20 minutes', now() - interval '90 minutes')
  ON CONFLICT (id) DO NOTHING;

  -- Seed match rows for open, matched, and in_progress requests
  INSERT INTO public.request_matches (request_id, donor_id, compatibility_rank, distance_km, match_score, response, responded_at)
  VALUES
    (req_open_crit,   u_don_11,   1, 0.81,   0.81, 'pending', NULL),
    (req_open_crit,   u_don_demo, 1, 5.10,   5.10, 'pending', NULL),
    (req_open_crit,   u_don_2,    2, 0.00, 100.00, 'pending', NULL),
    (req_open_crit,   u_don_12,   2, 5.56, 105.56, 'pending', NULL),

    (req_open_crit_2, u_don_2,    1, 0.93,   0.93, 'pending', NULL),
    (req_open_crit_2, u_don_12,   1, 6.43,   6.43, 'pending', NULL),

    (req_open_urg,    u_don_3,    1, 2.45,   2.45, 'pending', NULL),
    (req_open_urg,    u_don_14,   1, 3.81,   3.81, 'pending', NULL),
    (req_open_urg,    u_don_demo, 2, 4.33, 104.33, 'pending', NULL),
    (req_open_urg,    u_don_2,    2, 0.82, 100.82, 'pending', NULL),

    (req_open_urg_2,  u_don_16,   1, 4.51,   4.51, 'pending', NULL),
    (req_open_urg_2,  u_don_6,    1, 7.30,   7.30, 'pending', NULL),
    (req_open_urg_2,  u_don_2,    2, 5.09, 105.09, 'pending', NULL),

    (req_open_norm_1, u_don_4,    1, 2.80,   2.80, 'pending', NULL),
    (req_open_norm_1, u_don_13,   1, 4.02,   4.02, 'pending', NULL),

    (req_matched,     u_don_4,    1, 1.20,   1.20, 'accepted', now() - interval '19 minutes'),
    (req_matched_2,   u_don_7,    1, 0.00,   0.00, 'accepted', now() - interval '12 minutes'),
    (req_in_prog,     u_don_5,    1, 4.98,   4.98, 'accepted', now() - interval '28 minutes')
  ON CONFLICT (request_id, donor_id) DO NOTHING;

  -- Seed donations for matched, in_progress, & fulfilled requests
  INSERT INTO public.donations (request_id, donor_id, requester_id, blood_group, status, completed_at)
  VALUES
    (req_matched,   u_don_4, u_req_demo, 'B+',  'scheduled',   NULL),
    (req_matched_2, u_don_7, u_req_3,    'B-',  'scheduled',   NULL),
    (req_in_prog,   u_don_5, u_req_2,    'AB+', 'in_progress', NULL),
    (req_fulfilled, u_don_2, u_req_2,    'O-',  'completed',   now() - interval '4 days' + interval '52 minutes')
  ON CONFLICT (request_id) DO NOTHING;

  -- Seed initial notifications for demo accounts
  INSERT INTO public.notifications (recipient_id, type, title, message, payload, is_urgent)
  VALUES
    (u_don_demo, 'blood_request', 'CRITICAL: O+ Blood Needed',
     '2 unit(s) needed near Tennur, Tiruchirappalli (Kauvery Hospital Tennur) — 5.10 km away.',
     jsonb_build_object('request_id', req_open_crit, 'blood_group', 'O+', 'urgency', 'critical', 'distance_km', 5.10),
     true),
    (u_req_demo, 'request_matched', 'Donor Matched',
     'Prakash (B+) accepted your B+ request at MGMGH Blood Bank. Contact is now unlocked.',
     jsonb_build_object('request_id', req_matched, 'donor_id', u_don_4),
     true),
    (u_coord_demo, 'blood_request', 'Unmatched Critical: O- at MGMGH',
     '2 unit(s) O- critical request open at MGMGH Blood Bank, Puthur.',
     jsonb_build_object('request_id', req_open_crit_2, 'blood_group', 'O-', 'urgency', 'critical'),
     true)
  ON CONFLICT DO NOTHING;
END $$;
