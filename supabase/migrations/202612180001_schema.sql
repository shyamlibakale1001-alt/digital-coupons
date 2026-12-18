-- Hostel Mess Coupon System: Core Schema
-- All business dates and meal-slot checks use the Asia/Kolkata timezone
-- and the Postgres server clock (now()).

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Helper: current timestamp in Asia/Kolkata (wall-clock timestamp without tz)
CREATE OR REPLACE FUNCTION public.ist_now()
RETURNS TIMESTAMP
LANGUAGE sql
STABLE
AS $$
  SELECT now() AT TIME ZONE 'Asia/Kolkata';
$$;

-- Helper: current date in Asia/Kolkata
CREATE OR REPLACE FUNCTION public.ist_today()
RETURNS DATE
LANGUAGE sql
STABLE
AS $$
  SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date;
$$;

-- Helper: current month's first day in Asia/Kolkata
CREATE OR REPLACE FUNCTION public.ist_month()
RETURNS DATE
LANGUAGE sql
STABLE
AS $$
  SELECT date_trunc('month', now() AT TIME ZONE 'Asia/Kolkata')::date;
$$;

-- 1. Profiles (links 1-to-1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('student', 'volunteer', 'admin')),
  full_name TEXT NOT NULL,
  roll_no TEXT UNIQUE, -- nullable for staff (volunteer / admin)
  room TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Meal slots (Asia/Kolkata wall-clock times; window open when start_time <= time < end_time)
CREATE TABLE IF NOT EXISTS public.meal_slots (
  meal TEXT PRIMARY KEY CHECK (meal IN ('breakfast', 'lunch', 'snacks', 'dinner')),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  CHECK (start_time < end_time)
);

-- 3. Monthly coupon allowances (default 30 per meal per month)
CREATE TABLE IF NOT EXISTS public.allowances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  month DATE NOT NULL,
  meal TEXT NOT NULL CHECK (meal IN ('breakfast', 'lunch', 'snacks', 'dinner')),
  remaining INTEGER NOT NULL DEFAULT 30 CHECK (remaining >= 0),
  CHECK (month = date_trunc('month', month)::date),
  UNIQUE (student_id, month, meal)
);

-- 4. Daily coupons (one row per student, date, meal)
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT public.ist_today(),
  meal TEXT NOT NULL CHECK (meal IN ('breakfast', 'lunch', 'snacks', 'dinner')),
  status TEXT NOT NULL DEFAULT 'unused' CHECK (status IN ('unused', 'used')),
  used_at TIMESTAMPTZ,
  scanned_by UUID REFERENCES public.profiles(id),
  manual BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (student_id, date, meal)
);

-- 5. Short-lived QR tokens (server-generated random token + server clock timestamps)
CREATE TABLE IF NOT EXISTS public.qr_tokens (
  token TEXT PRIMARY KEY DEFAULT encode(extensions.gen_random_bytes(24), 'hex'),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  meal TEXT NOT NULL CHECK (meal IN ('breakfast', 'lunch', 'snacks', 'dinner')),
  date DATE NOT NULL DEFAULT public.ist_today(),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '60 seconds')
);

-- 6. Audit scan log (all scan attempts, including failures and manual approvals)
CREATE TABLE IF NOT EXISTS public.scan_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  time TIMESTAMPTZ NOT NULL DEFAULT now(),
  student_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  volunteer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  meal TEXT NOT NULL CHECK (meal IN ('breakfast', 'lunch', 'snacks', 'dinner')),
  result TEXT NOT NULL,
  manual BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_coupons_student_date ON public.coupons (student_id, date);
CREATE INDEX IF NOT EXISTS idx_qr_tokens_student_issued ON public.qr_tokens (student_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS idx_scan_log_time ON public.scan_log (time DESC);
