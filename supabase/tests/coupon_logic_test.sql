-- SQL Test Suite for Hostel Mess Coupon Functions
-- Run in a transaction that rolls back at the end, or on a local dev database.
-- Covers:
--   1. Double scan (allowed -> already_used)
--   2. Expired token (expired)
--   3. Meal outside its window (not_valid_now)
--   4. Student with 0 coupons (no_coupons_left)
--   5. Concurrent scan behavior (row locks & unique constraint)

BEGIN;

-- Create a test volunteer user + profile
INSERT INTO auth.users (id, instance_id, aud, role, email, created_at, updated_at)
VALUES ('22222222-2222-4222-8222-222222222201', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'volunteer@hostel.local', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, full_name, roll_no, room, active)
VALUES ('22222222-2222-4222-8222-222222222201', 'volunteer', 'Test Volunteer', NULL, NULL, true)
ON CONFLICT (id) DO NOTHING;

-- Temporarily widen dinner/test slot so tests pass regardless of wall-clock hour,
-- while keeping 'breakfast' closed (or vice versa) for the outside-window test.
DO $$
DECLARE
  v_aarav     UUID := '11111111-1111-4111-8111-111111111101';
  v_dev       UUID := '11111111-1111-4111-8111-111111111105';
  v_volunteer UUID := '22222222-2222-4222-8222-222222222201';
  v_today     DATE := public.ist_today();
  v_now_time  TIME := public.ist_now()::time;

  v_open_meal   TEXT := 'snacks';
  v_closed_meal TEXT := 'breakfast';
  v_issued      JSONB;
  v_res1        JSONB;
  v_res2        JSONB;
  v_exp_tok     TEXT;
  v_closed_tok  TEXT;
  v_dev_tok     TEXT;
  v_rem_before  INTEGER;
  v_rem_after   INTEGER;
BEGIN
  -- Ensure snacks is open right now and breakfast is closed right now (within test txn)
  UPDATE public.meal_slots
  SET start_time = (v_now_time - interval '15 minutes')::time,
      end_time   = (v_now_time + interval '15 minutes')::time
  WHERE meal = v_open_meal;

  UPDATE public.meal_slots
  SET start_time = '01:00:00'::time,
      end_time   = '01:05:00'::time
  WHERE meal = v_closed_meal;

  -- Clean up any prior today coupon for Aarav on snacks
  DELETE FROM public.coupons WHERE student_id = v_aarav AND date = v_today AND meal = v_open_meal;

  SELECT remaining INTO v_rem_before
  FROM public.allowances
  WHERE student_id = v_aarav AND month = public.ist_month() AND meal = v_open_meal;

  ---------------------------------------------------------------------------
  -- TEST 1: Double scan (first -> 'allowed', second -> 'already_used')
  ---------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_aarav::text, true);
  v_issued := public.issue_qr(v_open_meal);

  PERFORM set_config('request.jwt.claim.sub', v_volunteer::text, true);
  v_res1 := public.verify_scan(v_issued->>'token');
  ASSERT v_res1->>'result' = 'allowed', format('Expected allowed, got %s', v_res1);

  SELECT remaining INTO v_rem_after
  FROM public.allowances
  WHERE student_id = v_aarav AND month = public.ist_month() AND meal = v_open_meal;
  ASSERT v_rem_after = v_rem_before - 1, 'Allowance should decrement by 1';

  v_res2 := public.verify_scan(v_issued->>'token');
  ASSERT v_res2->>'result' = 'already_used', format('Expected already_used, got %s', v_res2);
  ASSERT v_res2->>'used_at' IS NOT NULL, 'Expected used_at on already_used';

  ---------------------------------------------------------------------------
  -- TEST 2: Expired token -> 'expired'
  ---------------------------------------------------------------------------
  INSERT INTO public.qr_tokens (student_id, meal, date, issued_at, expires_at)
  VALUES (v_aarav, v_open_meal, v_today, now() - interval '120 seconds', now() - interval '60 seconds')
  RETURNING token INTO v_exp_tok;

  v_res1 := public.verify_scan(v_exp_tok);
  ASSERT v_res1->>'result' = 'expired', format('Expected expired, got %s', v_res1);

  ---------------------------------------------------------------------------
  -- TEST 3: Meal outside its window -> 'not_valid_now'
  ---------------------------------------------------------------------------
  INSERT INTO public.qr_tokens (student_id, meal, date, issued_at, expires_at)
  VALUES (v_aarav, v_closed_meal, v_today, now(), now() + interval '60 seconds')
  RETURNING token INTO v_closed_tok;

  v_res1 := public.verify_scan(v_closed_tok);
  ASSERT v_res1->>'result' = 'not_valid_now', format('Expected not_valid_now, got %s', v_res1);

  ---------------------------------------------------------------------------
  -- TEST 4: Student with 0 coupons (Dev Sharma) -> 'no_coupons_left'
  ---------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', v_dev::text, true);
  v_issued := public.issue_qr(v_open_meal);
  v_dev_tok := v_issued->>'token';

  PERFORM set_config('request.jwt.claim.sub', v_volunteer::text, true);
  v_res1 := public.verify_scan(v_dev_tok);
  ASSERT v_res1->>'result' = 'no_coupons_left', format('Expected no_coupons_left, got %s', v_res1);

  RAISE NOTICE 'Tests 1-4 passed!';
END $$;

ROLLBACK;

-- TEST 5: Two scans at the same moment (run across two concurrent psql sessions):
-- Session A:
--   BEGIN;
--   SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222201', true);
--   SELECT public.verify_scan('<valid-token>'); -- acquires FOR UPDATE lock on qr_tokens, allowances, coupons
--   -- (pause before COMMIT)
-- Session B (at the same moment):
--   SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222201', true);
--   SELECT public.verify_scan('<valid-token>'); -- blocks on FOR UPDATE until Session A commits
-- Session A:
--   COMMIT; -- returns {"result": "allowed", ...}
-- Session B immediately unblocks and returns {"result": "already_used", "used_at": ...}
-- Only 1 coupon row is marked used and allowance is decremented once.
