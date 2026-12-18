-- Hostel Mess Coupon System: Seed Data
-- Seeds meal slots and the 6 sample students from the build brief.

-- 1. Meal slots (Asia/Kolkata)
INSERT INTO public.meal_slots (meal, start_time, end_time) VALUES
  ('breakfast', '07:30:00', '09:30:00'),
  ('lunch',     '12:30:00', '14:30:00'),
  ('snacks',    '16:30:00', '17:30:00'),
  ('dinner',    '19:30:00', '21:30:00')
ON CONFLICT (meal) DO UPDATE
  SET start_time = EXCLUDED.start_time,
      end_time   = EXCLUDED.end_time;

-- 2. Sample students (auth.users stubs + profiles + current month allowances + today's used coupons)
DO $$
DECLARE
  v_month DATE := public.ist_month();
  v_today DATE := public.ist_today();

  v_shyamli    UUID := '11111111-1111-4111-8111-111111111101';
  v_janhavi    UUID := '11111111-1111-4111-8111-111111111102';
  v_abhinandan UUID := '11111111-1111-4111-8111-111111111103';
  v_aanya      UUID := '11111111-1111-4111-8111-111111111104';
  v_tanmay     UUID := '11111111-1111-4111-8111-111111111105';
  v_sapna      UUID := '11111111-1111-4111-8111-111111111106';
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_shyamli,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'e26b07f0813@adypu.edu.in', '{"provider":"email","providers":["email"]}', '{"full_name":"Shyamli Bakale"}',     now(), now()),
    (v_janhavi,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'e26b07f0816@adypu.edu.in', '{"provider":"email","providers":["email"]}', '{"full_name":"Janhavi Sharma"}',     now(), now()),
    (v_abhinandan, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'e26b07f0596@adypu.edu.in', '{"provider":"email","providers":["email"]}', '{"full_name":"Abhinandan Rathore"}', now(), now()),
    (v_aanya,      '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'e26b07f0758@adypu.edu.in', '{"provider":"email","providers":["email"]}', '{"full_name":"Aanya Ahuja"}',        now(), now()),
    (v_tanmay,     '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'e26b07f0588@adypu.edu.in', '{"provider":"email","providers":["email"]}', '{"full_name":"Tanmay Gahlot"}',      now(), now()),
    (v_sapna,      '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'e26b07f0703@adypu.edu.in', '{"provider":"email","providers":["email"]}', '{"full_name":"Sapna Talke"}',        now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, role, full_name, roll_no, room, active) VALUES
    (v_shyamli,    'student', 'Shyamli Bakale',     'E26B07F0813', 'B-214', true),
    (v_janhavi,    'student', 'Janhavi Sharma',     'E26B07F0816', 'B-108', true),
    (v_abhinandan, 'student', 'Abhinandan Rathore', 'E26B07F0596', 'A-305', true),
    (v_aanya,      'student', 'Aanya Ahuja',        'E26B07F0758', 'A-112', true),
    (v_tanmay,     'student', 'Tanmay Gahlot',      'E26B07F0588', 'C-221', true),
    (v_sapna,      'student', 'Sapna Talke',        'E26B07F0703', 'B-317', true)
  ON CONFLICT (id) DO NOTHING;

  -- Monthly allowances (B / L / S / D) for current Asia/Kolkata month
  INSERT INTO public.allowances (student_id, month, meal, remaining) VALUES
    -- Shyamli Bakale: 24/22/25/23
    (v_shyamli,    v_month, 'breakfast', 24),
    (v_shyamli,    v_month, 'lunch',     22),
    (v_shyamli,    v_month, 'snacks',    25),
    (v_shyamli,    v_month, 'dinner',    23),
    -- Janhavi Sharma: 20/18/22/19
    (v_janhavi,    v_month, 'breakfast', 20),
    (v_janhavi,    v_month, 'lunch',     18),
    (v_janhavi,    v_month, 'snacks',    22),
    (v_janhavi,    v_month, 'dinner',    19),
    -- Abhinandan Rathore: 30/30/30/30
    (v_abhinandan, v_month, 'breakfast', 30),
    (v_abhinandan, v_month, 'lunch',     30),
    (v_abhinandan, v_month, 'snacks',    30),
    (v_abhinandan, v_month, 'dinner',    30),
    -- Aanya Ahuja: 10/8/12/9
    (v_aanya,      v_month, 'breakfast', 10),
    (v_aanya,      v_month, 'lunch',      8),
    (v_aanya,      v_month, 'snacks',    12),
    (v_aanya,      v_month, 'dinner',     9),
    -- Tanmay Gahlot: 0/0/0/0
    (v_tanmay,     v_month, 'breakfast',  0),
    (v_tanmay,     v_month, 'lunch',      0),
    (v_tanmay,     v_month, 'snacks',     0),
    (v_tanmay,     v_month, 'dinner',     0),
    -- Sapna Talke: 15/14/16/15
    (v_sapna,      v_month, 'breakfast', 15),
    (v_sapna,      v_month, 'lunch',     14),
    (v_sapna,      v_month, 'snacks',    16),
    (v_sapna,      v_month, 'dinner',    15)
  ON CONFLICT (student_id, month, meal) DO NOTHING;

  -- Today's pre-used coupons (Asia/Kolkata timestamps)
  INSERT INTO public.coupons (student_id, date, meal, status, used_at, manual) VALUES
    (v_shyamli,  v_today, 'breakfast', 'used', (v_today + time '08:12:00') AT TIME ZONE 'Asia/Kolkata', false),
    (v_shyamli,  v_today, 'lunch',     'used', (v_today + time '13:05:00') AT TIME ZONE 'Asia/Kolkata', false),
    (v_sapna,    v_today, 'snacks',    'used', (v_today + time '16:38:00') AT TIME ZONE 'Asia/Kolkata', false)
  ON CONFLICT (student_id, date, meal) DO NOTHING;
END $$;
