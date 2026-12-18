-- Hostel Mess Coupon System: Auth & Staff Management Helpers
-- NOTE: In Supabase Dashboard -> Authentication -> Providers -> Email:
--   Disable "Allow new users to sign up" (or use shouldCreateUser: false)
--   so anyone not already in auth.users + public.profiles cannot sign up.

-- Admin-only: activate or deactivate a staff account (volunteer or admin)
CREATE OR REPLACE FUNCTION public.admin_set_staff_active(
  p_staff_id UUID,
  p_active BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_is_admin BOOLEAN := false;
  v_updated public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_uid AND role = 'admin' AND active = true
  ) INTO v_is_admin;

  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Only active admins can update staff accounts';
  END IF;

  IF p_staff_id = v_uid AND p_active = false THEN
    RAISE EXCEPTION 'Admins cannot deactivate their own account';
  END IF;

  UPDATE public.profiles
  SET active = p_active
  WHERE id = p_staff_id
    AND role IN ('volunteer', 'admin')
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Staff profile not found';
  END IF;

  RETURN jsonb_build_object(
    'id', v_updated.id,
    'full_name', v_updated.full_name,
    'role', v_updated.role,
    'active', v_updated.active
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_staff_active(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_staff_active(UUID, BOOLEAN) TO authenticated;
