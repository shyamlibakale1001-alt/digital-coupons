-- Helper RPC so volunteers/admins can read the served count for a meal slot today
-- without granting direct SELECT access on public.coupons to volunteers.

CREATE OR REPLACE FUNCTION public.get_served_count(p_meal TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_allowed BOOLEAN := false;
  v_count INTEGER := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_uid AND role IN ('volunteer', 'admin') AND active = true
  ) INTO v_allowed;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Only active volunteers or admins can read served count';
  END IF;

  SELECT COUNT(*)::integer INTO v_count
  FROM public.coupons
  WHERE date = public.ist_today()
    AND meal = p_meal
    AND status = 'used';

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.get_served_count(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_served_count(TEXT) TO authenticated;
