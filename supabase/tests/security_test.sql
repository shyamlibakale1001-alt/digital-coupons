-- Security Verification Tests for Hostel Mess Coupon System
-- Run inside a transaction that rolls back at the end.

BEGIN;

DO $$
DECLARE
  v_aarav     UUID := '11111111-1111-4111-8111-111111111101';
  v_riya      UUID := '11111111-1111-4111-8111-111111111102';
  v_volunteer UUID := '22222222-2222-4222-8222-222222222201';
  v_count     INTEGER;
  v_res       JSONB;
  v_old_tok   TEXT;
BEGIN
  -- Ensure test volunteer exists
  INSERT INTO auth.users (id, instance_id, aud, role, email, created_at, updated_at)
  VALUES (v_volunteer, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'vol.sec@hostel.local', now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, role, full_name, active)
  VALUES (v_volunteer, 'volunteer', 'Security Test Volunteer', true)
  ON CONFLICT (id) DO NOTHING;

  -- Switch to authenticated role as Aarav (student)
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', v_aarav::text, true);

  -- 1. Cross-student reads as student must return 0 rows
  SELECT COUNT(*) INTO v_count FROM public.profiles WHERE id = v_riya;
  ASSERT v_count = 0, 'Student must not read another student profile';

  SELECT COUNT(*) INTO v_count FROM public.allowances WHERE student_id = v_riya;
  ASSERT v_count = 0, 'Student must not read another student allowances';

  SELECT COUNT(*) INTO v_count FROM public.coupons WHERE student_id = v_riya;
  ASSERT v_count = 0, 'Student must not read another student coupons';

  SELECT COUNT(*) INTO v_count FROM public.scan_log;
  ASSERT v_count = 0, 'Student must not read scan_log';

  -- 2. Direct writes to coupons / allowances / scan_log must fail
  BEGIN
    INSERT INTO public.coupons (student_id, date, meal, status)
    VALUES (v_aarav, public.ist_today(), 'dinner', 'unused');
    RAISE EXCEPTION 'Direct insert into coupons should have failed';
  EXCEPTION WHEN insufficient_privilege THEN
    -- Expected
  END;

  BEGIN
    UPDATE public.allowances SET remaining = 99 WHERE student_id = v_aarav;
    RAISE EXCEPTION 'Direct update on allowances should have failed';
  EXCEPTION WHEN insufficient_privilege THEN
    -- Expected
  END;

  -- 3. Calling verify_scan as a student must fail
  BEGIN
    PERFORM public.verify_scan('fake-token');
    RAISE EXCEPTION 'Student calling verify_scan should have failed';
  EXCEPTION WHEN raise_exception THEN
    -- Expected: Only active volunteers or admins can verify scans
  END;

  -- 4. Replaying an old/expired token as volunteer must return 'expired'
  RESET ROLE;
  INSERT INTO public.qr_tokens (student_id, meal, date, issued_at, expires_at)
  VALUES (v_aarav, 'snacks', public.ist_today(), now() - interval '90 seconds', now() - interval '30 seconds')
  RETURNING token INTO v_old_tok;

  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', v_volunteer::text, true);

  v_res := public.verify_scan(v_old_tok);
  ASSERT v_res->>'result' = 'expired', format('Expected expired on replay, got %s', v_res);

  RAISE NOTICE 'ALL SECURITY TESTS PASSED';
END $$;

ROLLBACK;
