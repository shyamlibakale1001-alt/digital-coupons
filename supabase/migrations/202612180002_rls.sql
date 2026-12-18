-- Hostel Mess Coupon System: Row Level Security (RLS)
-- Nobody can write directly to coupons, allowances, or scan_log.
-- All writes happen exclusively through SECURITY DEFINER RPC functions.

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid() AND active = true;
$$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allowances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_log ENABLE ROW LEVEL SECURITY;

-- Revoke direct table writes from client roles on protected tables
REVOKE INSERT, UPDATE, DELETE ON public.coupons FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.allowances FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.scan_log FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.qr_tokens FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.meal_slots FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated;

-- profiles:
-- - Student: read only their own row
-- - Volunteer: read student rows (minimal info: id, full_name, roll_no, room, active) + own row
-- - Admin: read all rows
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS profiles_select_volunteer ON public.profiles;
CREATE POLICY profiles_select_volunteer ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    public.current_user_role() = 'volunteer'
    AND role = 'student'
  );

DROP POLICY IF EXISTS profiles_select_admin ON public.profiles;
CREATE POLICY profiles_select_admin ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.current_user_role() = 'admin');

-- meal_slots: readable by any authenticated user
DROP POLICY IF EXISTS meal_slots_select_auth ON public.meal_slots;
CREATE POLICY meal_slots_select_auth ON public.meal_slots
  FOR SELECT
  TO authenticated
  USING (true);

-- allowances: student reads own rows; admin reads all; no direct writes
DROP POLICY IF EXISTS allowances_select_own ON public.allowances;
CREATE POLICY allowances_select_own ON public.allowances
  FOR SELECT
  TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS allowances_select_admin ON public.allowances;
CREATE POLICY allowances_select_admin ON public.allowances
  FOR SELECT
  TO authenticated
  USING (public.current_user_role() = 'admin');

-- coupons: student reads own rows; admin reads all; no direct writes
DROP POLICY IF EXISTS coupons_select_own ON public.coupons;
CREATE POLICY coupons_select_own ON public.coupons
  FOR SELECT
  TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS coupons_select_admin ON public.coupons;
CREATE POLICY coupons_select_admin ON public.coupons
  FOR SELECT
  TO authenticated
  USING (public.current_user_role() = 'admin');

-- qr_tokens: student reads own tokens; admin reads all; writes via RPC only
DROP POLICY IF EXISTS qr_tokens_select_own ON public.qr_tokens;
CREATE POLICY qr_tokens_select_own ON public.qr_tokens
  FOR SELECT
  TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS qr_tokens_select_admin ON public.qr_tokens;
CREATE POLICY qr_tokens_select_admin ON public.qr_tokens
  FOR SELECT
  TO authenticated
  USING (public.current_user_role() = 'admin');

-- scan_log: admin reads all; no direct writes
DROP POLICY IF EXISTS scan_log_select_admin ON public.scan_log;
CREATE POLICY scan_log_select_admin ON public.scan_log
  FOR SELECT
  TO authenticated
  USING (public.current_user_role() = 'admin');
