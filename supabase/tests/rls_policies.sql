-- ============================================================================
-- BloodBridge — SQL Policy, Constraint, Matching & State-Machine Tests
-- ============================================================================
-- Run inside a transaction so seed state stays clean:
--   psql ... -f supabase/schema.sql -f supabase/seed.sql -f supabase/tests/rls_policies.sql
-- ============================================================================

BEGIN;

-- Helper assertion block using PL/pgSQL DO blocks (raises on any failure)
DO $$
DECLARE
  v_uid_req      uuid := '11111111-1111-4111-8111-111111111101';
  v_uid_req2     uuid := '11111111-1111-4111-8111-111111111102';
  v_uid_coord    uuid := '22222222-2222-4222-8222-222222222201';
  v_uid_don1     uuid := '33333333-3333-4333-8333-333333333301'; -- O+, eligible
  v_uid_don2     uuid := '33333333-3333-4333-8333-333333333302'; -- O-, eligible
  v_uid_don3     uuid := '33333333-3333-4333-8333-333333333303'; -- A+, eligible
  v_uid_don4     uuid := '33333333-3333-4333-8333-333333333304'; -- B+, matched on req_matched
  v_uid_don9     uuid := '33333333-3333-4333-8333-333333333309'; -- O+, 35-day cooldown
  v_uid_don10    uuid := '33333333-3333-4333-8333-333333333310'; -- A+, unavailable

  v_req_open      uuid := '44444444-4444-4444-8444-444444444401';
  v_req_matched   uuid := '44444444-4444-4444-8444-444444444403';
  v_req_fulfilled uuid := '44444444-4444-4444-8444-444444444404';
  v_req_expired   uuid := '44444444-4444-4444-8444-444444444405';

  v_count        integer;
  v_res          jsonb;
  v_new_req_id   uuid;
  v_clamped_id   uuid := '99999999-9999-4999-8999-999999999999';
  v_clamped_role public.user_role;
  v_err          text;
  v_don1_before  integer;
  v_don1_after   integer;
BEGIN
  -- Normalize seeded fixture state inside this rolled-back transaction so tests
  -- remain deterministic even after interactive UI testing.
  UPDATE public.profiles SET is_available = true,  last_donation_date = now() - interval '120 days', account_status = 'active' WHERE id = v_uid_don1;
  UPDATE public.profiles SET is_available = true,  last_donation_date = now() - interval '150 days', account_status = 'active' WHERE id = v_uid_don2;
  UPDATE public.profiles SET is_available = true,  last_donation_date = now() - interval '95 days',  account_status = 'active' WHERE id = v_uid_don4;
  UPDATE public.profiles SET is_available = true,  last_donation_date = now() - interval '35 days',  account_status = 'active' WHERE id = v_uid_don9;
  UPDATE public.profiles SET is_available = false, account_status = 'active' WHERE id = v_uid_don10;
  UPDATE public.profiles SET account_status = 'active' WHERE id IN (v_uid_req, v_uid_req2, v_uid_coord);

  UPDATE public.blood_requests
  SET status = 'open', accepted_donor_id = NULL, matched_at = NULL, fulfilled_at = NULL, expires_at = now() + interval '6 hours'
  WHERE id = v_req_open;

  UPDATE public.blood_requests
  SET status = 'matched', accepted_donor_id = v_uid_don4, matched_at = now() - interval '19 minutes', fulfilled_at = NULL, expires_at = now() + interval '2 hours'
  WHERE id = v_req_matched;

  UPDATE public.blood_requests
  SET status = 'open', accepted_donor_id = NULL, expires_at = now() - interval '20 minutes'
  WHERE id = v_req_expired;

  UPDATE public.request_matches
  SET response = 'pending', responded_at = NULL
  WHERE donor_id IN (v_uid_don1, v_uid_don2)
    AND responded_at > (now() - interval '15 minutes');

  -- --------------------------------------------------------------------------
  -- TEST 1: Signup role clamping trigger blocks self-elevation to coordinator
  -- --------------------------------------------------------------------------
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES (
    v_clamped_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'attacker@bloodbridge.in', 'x', now(), '{}'::jsonb,
    '{"full_name":"Attacker User","phone":"9443109999","role":"coordinator"}'::jsonb,
    now(), now()
  );

  SELECT role INTO v_clamped_role FROM public.profiles WHERE id = v_clamped_id;
  IF v_clamped_role <> 'requester' THEN
    RAISE EXCEPTION 'TEST 1 FAILED: Expected clamped role requester, got %', v_clamped_role;
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 2: Anon cannot read any profiles or blood_requests
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', 'anon', true);
  EXECUTE 'SET LOCAL ROLE anon';

  BEGIN
    SELECT count(*) INTO v_count FROM public.profiles;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'TEST 2 FAILED: anon read % rows from profiles', v_count;
    END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected
  END;

  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 3: Requester can read ONLY own profile (cannot read donor phones)
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_uid_req::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  SELECT count(*) INTO v_count FROM public.profiles;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'TEST 3a FAILED: requester saw % profiles (expected 1)', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.profiles WHERE id = v_uid_don1;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'TEST 3b FAILED: requester read donor profile PII directly';
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 4: Privileged profile column tamper guard (cannot elevate self)
  -- --------------------------------------------------------------------------
  BEGIN
    UPDATE public.profiles SET role = 'coordinator' WHERE id = v_uid_req;
    RAISE EXCEPTION 'TEST 4 FAILED: requester was able to change own role!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected 42501
  END;

  -- --------------------------------------------------------------------------
  -- TEST 5: get_matched_contact DENIED while request is open, ALLOWED once matched
  -- --------------------------------------------------------------------------
  BEGIN
    PERFORM public.get_matched_contact(v_req_open);
    RAISE EXCEPTION 'TEST 5a FAILED: get_matched_contact succeeded on open request';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected
  END;

  v_res := public.get_matched_contact(v_req_matched);
  IF v_res->>'donor_phone' <> '9443103004' THEN
    RAISE EXCEPTION 'TEST 5b FAILED: expected matched donor phone 9443103004, got %', v_res->>'donor_phone';
  END IF;

  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 6: Unrelated donor CANNOT call get_matched_contact on another pair's match
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_uid_don3::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  BEGIN
    PERFORM public.get_matched_contact(v_req_matched);
    RAISE EXCEPTION 'TEST 6a FAILED: unrelated donor read matched contact!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected
  END;

  -- Unrelated donor sees 0 rows in donations for req_matched
  SELECT count(*) INTO v_count FROM public.donations WHERE request_id = v_req_matched;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'TEST 6b FAILED: unrelated donor read % donation rows', v_count;
  END IF;

  -- Donor cannot call create_blood_request_and_match
  BEGIN
    PERFORM public.create_blood_request_and_match('O+', 1, 'urgent', 'priority', 10.824, 78.687, 'Thillai Nagar');
    RAISE EXCEPTION 'TEST 6c FAILED: donor created a blood request!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected
  END;

  -- Donor cannot call get_coordinator_metrics
  BEGIN
    PERFORM public.get_coordinator_metrics();
    RAISE EXCEPTION 'TEST 6d FAILED: donor accessed coordinator metrics!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected
  END;

  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 7: Matching RPC ranks exact + distance and excludes 90-day cooldown & paused
  -- --------------------------------------------------------------------------
  -- Isolate Test 7 from any live requests created during UI testing (rolled back at end)
  DELETE FROM public.blood_requests
  WHERE requester_id = v_uid_req
    AND id NOT IN (v_req_open, v_req_matched);

  PERFORM set_config('request.jwt.claim.sub', v_uid_req::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  v_res := public.create_blood_request_and_match(
    'O+', 1, 'critical', 'priority',
    10.8240, 78.6869, 'Thillai Nagar, Tiruchirappalli',
    'Apollo Speciality Hospital', 'Thillai Nagar Main Rd', 15, 'Urgent test'
  );
  v_new_req_id := (v_res->'request'->>'id')::uuid;

  -- Ensure u_don_demo (O+, eligible) is rank 1 and u_don_2 (O-, eligible) is rank 2
  IF (v_res->'matches'->0->>'donor_id')::uuid <> v_uid_don1 THEN
    RAISE EXCEPTION 'TEST 7a FAILED: expected O+ exact match donor first, got %', v_res->'matches';
  END IF;

  -- Ensure u_don_9 (35-day cooldown O+) is NOT in matches
  IF (v_res->'matches')::text LIKE '%' || v_uid_don9::text || '%' THEN
    RAISE EXCEPTION 'TEST 7b FAILED: 90-day cooldown donor appeared in matches!';
  END IF;

  -- Ensure u_don_10 (unavailable) is NOT in matches
  IF (v_res->'matches')::text LIKE '%' || v_uid_don10::text || '%' THEN
    RAISE EXCEPTION 'TEST 7c FAILED: unavailable donor appeared in matches!';
  END IF;

  -- Rate limit check: fill up to 3 concurrent open requests, then verify 4th is rejected.
  WHILE (
    SELECT count(*)
    FROM public.blood_requests
    WHERE requester_id = v_uid_req AND status = 'open' AND expires_at > now()
  ) < 3 LOOP
    PERFORM public.create_blood_request_and_match('A+', 1, 'normal', 'priority', 10.8240, 78.6869, 'Thillai Nagar');
  END LOOP;
  BEGIN
    PERFORM public.create_blood_request_and_match('B+', 1, 'normal', 'priority', 10.8240, 78.6869, 'Thillai Nagar');
    RAISE EXCEPTION 'TEST 7d FAILED: rate limit allowed >3 concurrent open requests!';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'Rate limit:%' THEN
      RAISE EXCEPTION 'TEST 7d unexpected error: %', SQLERRM;
    END IF;
  END;

  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 8: 90-day cooldown donor & incompatible donor CANNOT accept; atomic 1-winner
  -- --------------------------------------------------------------------------
  -- 8a: Cooldown donor blocked
  PERFORM set_config('request.jwt.claim.sub', v_uid_don9::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.accept_blood_request(v_new_req_id);
    RAISE EXCEPTION 'TEST 8a FAILED: cooldown donor accepted request!';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE '%90-day%' THEN RAISE; END IF;
  END;
  RESET ROLE;

  -- 8b: Incompatible B+ donor blocked on O+ request
  PERFORM set_config('request.jwt.claim.sub', v_uid_don4::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.accept_blood_request(v_new_req_id);
    RAISE EXCEPTION 'TEST 8b FAILED: incompatible B+ donor accepted O+ request!';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE '%not compatible%' THEN RAISE; END IF;
  END;
  RESET ROLE;

  -- 8c: Eligible O+ donor sees request in get_donor_feed() and accepts -> succeeds
  PERFORM set_config('request.jwt.claim.sub', v_uid_don1::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_count FROM public.get_donor_feed() WHERE id = v_new_req_id;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'TEST 8c FAILED: get_donor_feed() did not return v_new_req_id for eligible O+ donor';
  END IF;
  v_res := public.accept_blood_request(v_new_req_id);
  IF (v_res->'request'->>'status') <> 'matched' THEN
    RAISE EXCEPTION 'TEST 8c FAILED: status not matched after accept';
  END IF;

  -- Donor CAN now view matched contact
  v_res := public.get_matched_contact(v_new_req_id);
  IF v_res->>'requester_phone' <> '9443101001' THEN
    RAISE EXCEPTION 'TEST 8d FAILED: matched donor could not unlock requester phone';
  END IF;

  -- Donor CANNOT unilaterally mark request fulfilled
  BEGIN
    PERFORM public.transition_request_status(v_new_req_id, 'fulfilled');
    RAISE EXCEPTION 'TEST 8e FAILED: donor marked request fulfilled without requester/coordinator!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected
  END;

  -- Donor CAN mark matched -> in_progress
  v_res := public.transition_request_status(v_new_req_id, 'in_progress');
  IF v_res->>'status' <> 'in_progress' THEN
    RAISE EXCEPTION 'TEST 8f FAILED: expected in_progress';
  END IF;
  RESET ROLE;

  -- 8g: Second donor cannot accept already matched request
  PERFORM set_config('request.jwt.claim.sub', v_uid_don2::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.accept_blood_request(v_new_req_id);
    RAISE EXCEPTION 'TEST 8g FAILED: second donor double-accepted matched request!';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE '%already matched%' THEN RAISE; END IF;
  END;
  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 9: Requester fulfills request -> increments donor total_donations & cooldown
  -- --------------------------------------------------------------------------
  SELECT total_donations INTO v_don1_before FROM public.profiles WHERE id = v_uid_don1;

  PERFORM set_config('request.jwt.claim.sub', v_uid_req::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  v_res := public.transition_request_status(v_new_req_id, 'fulfilled');
  IF v_res->>'status' <> 'fulfilled' THEN
    RAISE EXCEPTION 'TEST 9a FAILED: expected fulfilled';
  END IF;

  -- Terminal transition guard: cannot cancel fulfilled request
  BEGIN
    PERFORM public.transition_request_status(v_new_req_id, 'cancelled');
    RAISE EXCEPTION 'TEST 9b FAILED: transitioned out of terminal fulfilled state!';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE '%terminal status%' THEN RAISE; END IF;
  END;
  RESET ROLE;

  SELECT total_donations INTO v_don1_after FROM public.profiles WHERE id = v_uid_don1;
  IF v_don1_after <> v_don1_before + 1 THEN
    RAISE EXCEPTION 'TEST 9c FAILED: donor total_donations did not increment (% -> %)', v_don1_before, v_don1_after;
  END IF;

  -- --------------------------------------------------------------------------
  -- TEST 10: Notifications isolation (donor 2 cannot read/update donor 1's notification)
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_uid_don2::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  SELECT count(*) INTO v_count FROM public.notifications WHERE recipient_id = v_uid_don1;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'TEST 10 FAILED: donor 2 read % notifications belonging to donor 1', v_count;
  END IF;
  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 11: Coordinator metrics & stale request expiry sweep
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_uid_coord::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  v_res := public.get_coordinator_metrics();
  IF (v_res->>'expired_pending_sweep')::integer < 1 THEN
    RAISE EXCEPTION 'TEST 11a FAILED: expected at least 1 expired request awaiting sweep';
  END IF;

  SELECT public.expire_stale_requests() INTO v_count;
  IF v_count < 1 THEN
    RAISE EXCEPTION 'TEST 11b FAILED: expire_stale_requests swept % rows', v_count;
  END IF;

  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 12: Column-level UPDATE grants block tampering notification title
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_uid_don1::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  BEGIN
    UPDATE public.notifications SET title = 'Hacked' WHERE recipient_id = v_uid_don1;
    RAISE EXCEPTION 'TEST 12a FAILED: user modified notification title!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected
  END;

  UPDATE public.notifications SET is_read = true, read_at = now() WHERE recipient_id = v_uid_don1;
  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 13: Direct SELECT on request_matches & blood_requests (no RLS recursion)
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_uid_req::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_count FROM public.request_matches;
  IF v_count < 1 THEN
    RAISE EXCEPTION 'TEST 13a FAILED: requester expected >=1 request_matches row, got %', v_count;
  END IF;
  RESET ROLE;

  PERFORM set_config('request.jwt.claim.sub', v_uid_don4::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_count FROM public.request_matches WHERE donor_id <> v_uid_don4;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'TEST 13b FAILED: donor saw % request_matches belonging to other donors', v_count;
  END IF;
  RESET ROLE;

  -- --------------------------------------------------------------------------
  -- TEST 14: Input bounds rejected (invalid units_needed & blank locality)
  -- --------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_uid_req2::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.create_blood_request_and_match('O+', 11, 'urgent', 'priority', 10.824, 78.687, 'Tennur');
    RAISE EXCEPTION 'TEST 14a FAILED: allowed units_needed > 10!';
  EXCEPTION WHEN invalid_parameter_value THEN
    IF SQLERRM NOT LIKE '%units_needed%' THEN RAISE; END IF;
  END;

  BEGIN
    PERFORM public.create_blood_request_and_match('O+', 1, 'urgent', 'priority', 10.824, 78.687, ' ');
    RAISE EXCEPTION 'TEST 14b FAILED: allowed blank locality!';
  EXCEPTION WHEN invalid_parameter_value THEN
    IF SQLERRM NOT LIKE '%Locality%' THEN RAISE; END IF;
  END;
  RESET ROLE;

  RAISE NOTICE 'ALL 14 RLS, MATCHING, RATE-LIMIT, ATOMIC-ACCEPT & STATE-MACHINE TESTS PASSED!';
END $$;

ROLLBACK;
