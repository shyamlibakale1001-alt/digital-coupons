-- Hostel Mess Coupon System: Server-Side RPC Functions
-- All functions are SECURITY DEFINER with a fixed search_path.
-- Server clock (now()) in Asia/Kolkata is the only clock used.

ALTER TABLE public.scan_log
  ALTER COLUMN meal DROP NOT NULL;

-- 1. issue_qr(meal): callable only by an active logged-in student
CREATE OR REPLACE FUNCTION public.issue_qr(p_meal TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_slot public.meal_slots%ROWTYPE;
  v_now_time TIME := public.ist_now()::time;
  v_today DATE := public.ist_today();
  v_used BOOLEAN;
  v_tok public.qr_tokens%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = v_uid AND role = 'student' AND active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only active students can issue a QR token';
  END IF;

  SELECT * INTO v_slot
  FROM public.meal_slots
  WHERE meal = p_meal;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid meal: %', p_meal;
  END IF;

  IF NOT (v_slot.start_time <= v_now_time AND v_now_time < v_slot.end_time) THEN
    RAISE EXCEPTION 'Meal window for % is not open now', p_meal;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.coupons
    WHERE student_id = v_uid
      AND date = v_today
      AND meal = p_meal
      AND status = 'used'
  ) INTO v_used;

  IF v_used THEN
    RAISE EXCEPTION 'Coupon for % has already been used today', p_meal;
  END IF;

  -- Remove any earlier token for this student and meal
  DELETE FROM public.qr_tokens
  WHERE student_id = v_uid
    AND meal = p_meal;

  -- Create new unguessable token expiring in 60 seconds
  INSERT INTO public.qr_tokens (student_id, meal, date, issued_at, expires_at)
  VALUES (v_uid, p_meal, v_today, now(), now() + interval '60 seconds')
  RETURNING * INTO v_tok;

  RETURN jsonb_build_object(
    'token', v_tok.token,
    'meal', v_tok.meal,
    'date', v_tok.date,
    'issued_at', v_tok.issued_at,
    'expires_at', v_tok.expires_at
  );
END;
$$;

-- 2. verify_scan(token): callable only by an active volunteer or admin
CREATE OR REPLACE FUNCTION public.verify_scan(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_volunteer_id UUID := auth.uid();
  v_staff public.profiles%ROWTYPE;
  v_tok public.qr_tokens%ROWTYPE;
  v_student public.profiles%ROWTYPE;
  v_slot public.meal_slots%ROWTYPE;
  v_allowance public.allowances%ROWTYPE;
  v_coupon public.coupons%ROWTYPE;
  v_now_time TIME := public.ist_now()::time;
  v_today DATE := public.ist_today();
  v_month DATE := public.ist_month();
  v_current_meal TEXT;
  v_used_at TIMESTAMPTZ;
BEGIN
  IF v_volunteer_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_staff
  FROM public.profiles
  WHERE id = v_volunteer_id
    AND role IN ('volunteer', 'admin')
    AND active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only active volunteers or admins can verify scans';
  END IF;

  -- Determine current open meal (for logging if token is missing)
  SELECT meal INTO v_current_meal
  FROM public.meal_slots
  WHERE start_time <= v_now_time AND v_now_time < end_time
  LIMIT 1;

  -- Lock token row if present
  SELECT * INTO v_tok
  FROM public.qr_tokens
  WHERE token = p_token
  FOR UPDATE;

  -- a. Token missing, wrong, or expired
  IF NOT FOUND OR v_tok.expires_at <= now() OR v_tok.date <> v_today THEN
    INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
    VALUES (v_tok.student_id, v_volunteer_id, COALESCE(v_tok.meal, v_current_meal), 'expired', false);

    RETURN jsonb_build_object('result', 'expired');
  END IF;

  SELECT * INTO v_student
  FROM public.profiles
  WHERE id = v_tok.student_id;

  -- b. Meal window not open now
  SELECT * INTO v_slot
  FROM public.meal_slots
  WHERE meal = v_tok.meal;

  IF NOT FOUND OR NOT (v_slot.start_time <= v_now_time AND v_now_time < v_slot.end_time) THEN
    INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
    VALUES (v_tok.student_id, v_volunteer_id, v_tok.meal, 'not_valid_now', false);

    RETURN jsonb_build_object(
      'result', 'not_valid_now',
      'meal', v_tok.meal,
      'student_name', v_student.full_name,
      'room', v_student.room
    );
  END IF;

  -- Lock allowance and coupon rows so concurrent scans serialize cleanly
  SELECT * INTO v_allowance
  FROM public.allowances
  WHERE student_id = v_tok.student_id
    AND month = v_month
    AND meal = v_tok.meal
  FOR UPDATE;

  INSERT INTO public.coupons (student_id, date, meal, status)
  VALUES (v_tok.student_id, v_today, v_tok.meal, 'unused')
  ON CONFLICT (student_id, date, meal) DO NOTHING;

  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE student_id = v_tok.student_id
    AND date = v_today
    AND meal = v_tok.meal
  FOR UPDATE;

  -- c. Allowance remaining for that meal this month is 0
  IF v_allowance.id IS NULL OR v_allowance.remaining <= 0 THEN
    INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
    VALUES (v_tok.student_id, v_volunteer_id, v_tok.meal, 'no_coupons_left', false);

    RETURN jsonb_build_object(
      'result', 'no_coupons_left',
      'meal', v_tok.meal,
      'student_name', v_student.full_name,
      'room', v_student.room
    );
  END IF;

  -- d. Coupon already used today
  IF v_coupon.status = 'used' THEN
    INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
    VALUES (v_tok.student_id, v_volunteer_id, v_tok.meal, 'already_used', false);

    RETURN jsonb_build_object(
      'result', 'already_used',
      'meal', v_tok.meal,
      'used_at', v_coupon.used_at,
      'student_name', v_student.full_name,
      'room', v_student.room
    );
  END IF;

  -- e. Mark coupon used, decrement allowance, and log allowed
  v_used_at := now();

  UPDATE public.coupons
  SET status = 'used',
      used_at = v_used_at,
      scanned_by = v_volunteer_id,
      manual = false
  WHERE id = v_coupon.id;

  UPDATE public.allowances
  SET remaining = remaining - 1
  WHERE id = v_allowance.id;

  INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
  VALUES (v_tok.student_id, v_volunteer_id, v_tok.meal, 'allowed', false);

  RETURN jsonb_build_object(
    'result', 'allowed',
    'student_name', v_student.full_name,
    'room', v_student.room,
    'meal', v_tok.meal,
    'used_at', v_used_at
  );
END;
$$;

-- 3. approve_manual(student_id): callable only by an active volunteer or admin
CREATE OR REPLACE FUNCTION public.approve_manual(p_student_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_volunteer_id UUID := auth.uid();
  v_staff public.profiles%ROWTYPE;
  v_student public.profiles%ROWTYPE;
  v_slot public.meal_slots%ROWTYPE;
  v_allowance public.allowances%ROWTYPE;
  v_coupon public.coupons%ROWTYPE;
  v_now_time TIME := public.ist_now()::time;
  v_today DATE := public.ist_today();
  v_month DATE := public.ist_month();
  v_used_at TIMESTAMPTZ;
BEGIN
  IF v_volunteer_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_staff
  FROM public.profiles
  WHERE id = v_volunteer_id
    AND role IN ('volunteer', 'admin')
    AND active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only active volunteers or admins can approve manually';
  END IF;

  SELECT * INTO v_student
  FROM public.profiles
  WHERE id = p_student_id AND role = 'student' AND active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active student not found: %', p_student_id;
  END IF;

  SELECT * INTO v_slot
  FROM public.meal_slots
  WHERE start_time <= v_now_time AND v_now_time < end_time
  LIMIT 1;

  IF NOT FOUND THEN
    INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
    VALUES (p_student_id, v_volunteer_id, NULL, 'not_valid_now', true);

    RETURN jsonb_build_object(
      'result', 'not_valid_now',
      'student_name', v_student.full_name,
      'room', v_student.room
    );
  END IF;

  -- Lock allowance and coupon rows
  SELECT * INTO v_allowance
  FROM public.allowances
  WHERE student_id = p_student_id
    AND month = v_month
    AND meal = v_slot.meal
  FOR UPDATE;

  INSERT INTO public.coupons (student_id, date, meal, status)
  VALUES (p_student_id, v_today, v_slot.meal, 'unused')
  ON CONFLICT (student_id, date, meal) DO NOTHING;

  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE student_id = p_student_id
    AND date = v_today
    AND meal = v_slot.meal
  FOR UPDATE;

  -- c. Allowance remaining is 0
  IF v_allowance.id IS NULL OR v_allowance.remaining <= 0 THEN
    INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
    VALUES (p_student_id, v_volunteer_id, v_slot.meal, 'no_coupons_left', true);

    RETURN jsonb_build_object(
      'result', 'no_coupons_left',
      'meal', v_slot.meal,
      'student_name', v_student.full_name,
      'room', v_student.room
    );
  END IF;

  -- d. Already used today
  IF v_coupon.status = 'used' THEN
    INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
    VALUES (p_student_id, v_volunteer_id, v_slot.meal, 'already_used', true);

    RETURN jsonb_build_object(
      'result', 'already_used',
      'meal', v_slot.meal,
      'used_at', v_coupon.used_at,
      'student_name', v_student.full_name,
      'room', v_student.room
    );
  END IF;

  -- e. Mark used manually, decrement allowance, log allowed
  v_used_at := now();

  UPDATE public.coupons
  SET status = 'used',
      used_at = v_used_at,
      scanned_by = v_volunteer_id,
      manual = true
  WHERE id = v_coupon.id;

  UPDATE public.allowances
  SET remaining = remaining - 1
  WHERE id = v_allowance.id;

  INSERT INTO public.scan_log (student_id, volunteer_id, meal, result, manual)
  VALUES (p_student_id, v_volunteer_id, v_slot.meal, 'allowed', true);

  RETURN jsonb_build_object(
    'result', 'allowed',
    'student_name', v_student.full_name,
    'room', v_student.room,
    'meal', v_slot.meal,
    'used_at', v_used_at
  );
END;
$$;

-- 4. monthly_reset(default_remaining): creates next month's allowances
CREATE OR REPLACE FUNCTION public.monthly_reset(p_default_remaining INTEGER DEFAULT 30)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_is_admin BOOLEAN := false;
  v_next_month DATE := (date_trunc('month', now() AT TIME ZONE 'Asia/Kolkata') + interval '1 month')::date;
  v_inserted INTEGER := 0;
BEGIN
  IF p_default_remaining < 0 THEN
    RAISE EXCEPTION 'Default remaining must be non-negative';
  END IF;

  -- Allow service/cron calls (auth.uid() IS NULL) or active admin users
  IF v_uid IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = v_uid AND role = 'admin' AND active = true
    ) INTO v_is_admin;

    IF NOT v_is_admin THEN
      RAISE EXCEPTION 'Only admins can run monthly_reset';
    END IF;
  END IF;

  INSERT INTO public.allowances (student_id, month, meal, remaining)
  SELECT p.id, v_next_month, m.meal, p_default_remaining
  FROM public.profiles p
  CROSS JOIN (VALUES ('breakfast'), ('lunch'), ('snacks'), ('dinner')) AS m(meal)
  WHERE p.role = 'student' AND p.active = true
  ON CONFLICT (student_id, month, meal) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

-- Lock down execute privileges
REVOKE ALL ON FUNCTION public.issue_qr(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.verify_scan(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.approve_manual(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.monthly_reset(INTEGER) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.issue_qr(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_scan(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_manual(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.monthly_reset(INTEGER) TO authenticated;
