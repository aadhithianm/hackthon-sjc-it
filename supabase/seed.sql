-- ============================================================================
-- BloodBridge (CODEVERSE '26) — Tiruchirappalli Demo Seed Data
-- ============================================================================
-- Creates:
--   - 3 Primary Demo Logins (password for all demo accounts: BloodBridge@2026)
--       * requester@bloodbridge.in   (Karthik Subramanian — Thillai Nagar)
--       * donor@bloodbridge.in       (Kavitha Sundaram — O+, Srirangam, eligible)
--       * coordinator@bloodbridge.in (Dr. Aravindhan Natarajan — MGMGH Puthur)
--   - 9 Additional Tiruchirappalli Donors across neighborhoods & blood groups
--     (including 2 in 90-day cooldown and 1 unavailable to showcase filtering)
--   - Sample open (critical/urgent), matched, fulfilled, and expired requests
--     around Tiruchirappalli hospitals (Kauvery Tennur, Apollo Thillai Nagar, MGMGH)
-- ============================================================================

DO $$
DECLARE
  v_pass text := crypt('BloodBridge@2026', gen_salt('bf'));

  -- Fixed deterministic UUIDs for idempotent seeding
  u_req_demo   uuid := '11111111-1111-4111-8111-111111111101';
  u_req_2      uuid := '11111111-1111-4111-8111-111111111102';
  u_coord_demo uuid := '22222222-2222-4222-8222-222222222201';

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

  req_open_crit uuid := '44444444-4444-4444-8444-444444444401';
  req_open_urg  uuid := '44444444-4444-4444-8444-444444444402';
  req_matched   uuid := '44444444-4444-4444-8444-444444444403';
  req_fulfilled uuid := '44444444-4444-4444-8444-444444444404';
  req_expired   uuid := '44444444-4444-4444-8444-444444444405';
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

    -- Additional Tiruchirappalli donors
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

    -- Cooldown donor (donated 35 days ago -> must be excluded by 90+ day rule!)
    (u_don_9, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'mohan.cooldown@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Mohanraj Krishnan","phone":"9443103009","role":"donor","blood_group":"O+","locality":"Thillai Nagar, Tiruchirappalli","lat":10.8255,"lng":78.6875}'::jsonb,
     now(), now()),

    -- Unavailable donor (toggled off)
    (u_don_10, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'priya.paused@bloodbridge.in', v_pass, now(),
     '{"provider":"email","providers":["email"]}'::jsonb,
     '{"full_name":"Priyadharshini K","phone":"9443103010","role":"donor","blood_group":"A+","locality":"KK Nagar, Tiruchirappalli","lat":10.7860,"lng":78.6860}'::jsonb,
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
    u_req_demo, u_req_2, u_coord_demo,
    u_don_demo, u_don_2, u_don_3, u_don_4, u_don_5, u_don_6, u_don_7, u_don_8, u_don_9, u_don_10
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
    u_req_demo, u_req_2, u_coord_demo,
    u_don_demo, u_don_2, u_don_3, u_don_4, u_don_5, u_don_6, u_don_7, u_don_8, u_don_9, u_don_10
  )
  ON CONFLICT DO NOTHING;

  -- Promote coordinator (role clamped during auth.users insert, promoted explicitly here as DB owner)
  UPDATE public.profiles
  SET role = 'coordinator',
      organization_name = 'MGMGH Blood Bank, Tiruchirappalli'
  WHERE id = u_coord_demo;

  -- Set realistic donation history & cooldown states
  UPDATE public.profiles SET total_donations = 6, last_donation_date = now() - interval '120 days' WHERE id = u_don_demo;
  UPDATE public.profiles SET total_donations = 14, last_donation_date = now() - interval '150 days' WHERE id = u_don_2;
  UPDATE public.profiles SET total_donations = 4, last_donation_date = now() - interval '110 days' WHERE id = u_don_3;
  UPDATE public.profiles SET total_donations = 7, last_donation_date = now() - interval '95 days'  WHERE id = u_don_4;
  UPDATE public.profiles SET total_donations = 2, last_donation_date = now() - interval '200 days' WHERE id = u_don_5;
  UPDATE public.profiles SET total_donations = 9, last_donation_date = now() - interval '105 days' WHERE id = u_don_6;
  UPDATE public.profiles SET total_donations = 5, last_donation_date = NULL WHERE id = u_don_7;
  UPDATE public.profiles SET total_donations = 3, last_donation_date = now() - interval '180 days' WHERE id = u_don_8;
  UPDATE public.profiles SET total_donations = 8, last_donation_date = now() - interval '35 days'  WHERE id = u_don_9;  -- In 90-day cooldown
  UPDATE public.profiles SET total_donations = 3, is_available = false WHERE id = u_don_10; -- Paused

  -- 2. Seed Tiruchirappalli Blood Requests
  INSERT INTO public.blood_requests (
    id, requester_id, blood_group, units_needed, urgency, compatibility_mode, status,
    lat, lng, locality, hospital_name, address, search_radius_km, notes,
    accepted_donor_id, matched_at, fulfilled_at, expires_at, created_at
  )
  VALUES
    -- Open CRITICAL request (Kauvery Hospital, Tennur — O+ needed, expires in 6 hours for demo readiness)
    (req_open_crit, u_req_demo, 'O+', 2, 'critical', 'priority', 'open',
     10.8169, 78.6889, 'Tennur, Tiruchirappalli', 'Kauvery Hospital Tennur', 'Link Road, Tennur, Tiruchirappalli 620017',
     15, 'Emergency trauma surgery in ICU Ward 3. Family waiting at blood bank counter.',
     NULL, NULL, NULL, now() + interval '6 hours', now() - interval '8 minutes'),

    -- Open URGENT request (Apollo Speciality Hospital, Thillai Nagar — A+ needed)
    (req_open_urg, u_req_2, 'A+', 1, 'urgent', 'priority', 'open',
     10.8240, 78.6869, 'Thillai Nagar, Tiruchirappalli', 'Apollo Speciality Hospital', 'Ariyamangalam / Thillai Nagar Main Rd, Tiruchirappalli',
     20, 'Scheduled cardiac procedure tomorrow morning; cross-match needed today.',
     NULL, NULL, NULL, now() + interval '8 hours', now() - interval '14 minutes'),

    -- Matched request (MGMGH Puthur — B+ matched with Prakash)
    (req_matched, u_req_demo, 'B+', 1, 'urgent', 'priority', 'matched',
     10.8155, 78.6805, 'Puthur, Tiruchirappalli', 'MGMGH Blood Bank', 'Mahatma Gandhi Memorial Govt Hospital, Puthur, Tiruchirappalli',
     15, 'Post-operative hemoglobin support.',
     u_don_4, now() - interval '19 minutes', NULL, now() + interval '2 hours', now() - interval '25 minutes'),

    -- Fulfilled request (Cantonment — O- fulfilled by Selvakumar, response time = 7 min)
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

  -- Seed match rows for open & matched requests
  INSERT INTO public.request_matches (request_id, donor_id, compatibility_rank, distance_km, match_score, response, responded_at)
  VALUES
    (req_open_crit, u_don_demo, 1, 5.10, 5.10, 'pending', NULL),
    (req_open_crit, u_don_2,    2, 0.00, 100.00, 'pending', NULL),
    (req_open_urg,  u_don_3,    1, 2.45, 2.45, 'pending', NULL),
    (req_open_urg,  u_don_demo, 2, 4.33, 104.33, 'pending', NULL),
    (req_open_urg,  u_don_2,    2, 0.82, 100.82, 'pending', NULL),
    (req_matched,   u_don_4,    1, 1.20, 1.20, 'accepted', now() - interval '19 minutes')
  ON CONFLICT (request_id, donor_id) DO NOTHING;

  -- Seed donations for matched & fulfilled requests
  INSERT INTO public.donations (request_id, donor_id, requester_id, blood_group, status, completed_at)
  VALUES
    (req_matched,   u_don_4, u_req_demo, 'B+', 'scheduled', NULL),
    (req_fulfilled, u_don_2, u_req_2,    'O-', 'completed', now() - interval '4 days' + interval '52 minutes')
  ON CONFLICT (request_id) DO NOTHING;

  -- Seed initial notifications for demo accounts
  INSERT INTO public.notifications (recipient_id, type, title, message, payload, is_urgent)
  VALUES
    (u_don_demo, 'blood_request', 'CRITICAL: O+ Blood Needed',
     '2 unit(s) needed near Tennur, Tiruchirappalli (Kauvery Hospital Tennur) — 5.10 km away.',
     jsonb_build_object('request_id', req_open_crit, 'blood_group', 'O+', 'urgency', 'critical', 'distance_km', 5.10),
     true),
    (u_req_demo, 'request_matched', 'Donor Matched!',
     'Prakash (B+) accepted your B+ request at MGMGH Blood Bank. Contact is now unlocked.',
     jsonb_build_object('request_id', req_matched, 'donor_id', u_don_4),
     true)
  ON CONFLICT DO NOTHING;
END $$;
