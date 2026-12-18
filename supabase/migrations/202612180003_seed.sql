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

  v_aarav  UUID := '11111111-1111-4111-8111-111111111101';
  v_riya   UUID := '11111111-1111-4111-8111-111111111102';
  v_kabir  UUID := '11111111-1111-4111-8111-111111111103';
  v_sneha  UUID := '11111111-1111-4111-8111-111111111104';
  v_dev    UUID := '11111111-1111-4111-8111-111111111105';
  v_ananya UUID := '11111111-1111-4111-8111-111111111106';
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_aarav,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'aarav.mehta@hostel.local',  '{"provider":"email","providers":["email"]}', '{"full_name":"Aarav Mehta"}',  now(), now()),
    (v_riya,   '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'riya.kulkarni@hostel.local','{"provider":"email","providers":["email"]}', '{"full_name":"Riya Kulkarni"}',now(), now()),
    (v_kabir,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'kabir.singh@hostel.local',  '{"provider":"email","providers":["email"]}', '{"full_name":"Kabir Singh"}',  now(), now()),
    (v_sneha,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sneha.patil@hostel.local',  '{"provider":"email","providers":["email"]}', '{"full_name":"Sneha Patil"}',  now(), now()),
    (v_dev,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dev.sharma@hostel.local',   '{"provider":"email","providers":["email"]}', '{"full_name":"Dev Sharma"}',   now(), now()),
    (v_ananya, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ananya.rao@hostel.local',   '{"provider":"email","providers":["email"]}', '{"full_name":"Ananya Rao"}',   now(), now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, role, full_name, roll_no, room, active) VALUES
    (v_aarav,  'student', 'Aarav Mehta',   '23CS1014', 'B-214', true),
    (v_riya,   'student', 'Riya Kulkarni', '23EC1042', 'B-108', true),
    (v_kabir,  'student', 'Kabir Singh',   '24ME1008', 'A-305', true),
    (v_sneha,  'student', 'Sneha Patil',   '23EE1029', 'A-112', true),
    (v_dev,    'student', 'Dev Sharma',    '22CE1051', 'C-221', true),
    (v_ananya, 'student', 'Ananya Rao',    '23CS1088', 'B-317', true)
  ON CONFLICT (id) DO NOTHING;

  -- Monthly allowances (B / L / S / D) for current Asia/Kolkata month
  INSERT INTO public.allowances (student_id, month, meal, remaining) VALUES
    -- Aarav Mehta: 24/22/25/23
    (v_aarav,  v_month, 'breakfast', 24),
    (v_aarav,  v_month, 'lunch',     22),
    (v_aarav,  v_month, 'snacks',    25),
    (v_aarav,  v_month, 'dinner',    23),
    -- Riya Kulkarni: 20/18/22/19
    (v_riya,   v_month, 'breakfast', 20),
    (v_riya,   v_month, 'lunch',     18),
    (v_riya,   v_month, 'snacks',    22),
    (v_riya,   v_month, 'dinner',    19),
    -- Kabir Singh: 30/30/30/30
    (v_kabir,  v_month, 'breakfast', 30),
    (v_kabir,  v_month, 'lunch',     30),
    (v_kabir,  v_month, 'snacks',    30),
    (v_kabir,  v_month, 'dinner',    30),
    -- Sneha Patil: 10/8/12/9
    (v_sneha,  v_month, 'breakfast', 10),
    (v_sneha,  v_month, 'lunch',      8),
    (v_sneha,  v_month, 'snacks',    12),
    (v_sneha,  v_month, 'dinner',     9),
    -- Dev Sharma: 0/0/0/0
    (v_dev,    v_month, 'breakfast',  0),
    (v_dev,    v_month, 'lunch',      0),
    (v_dev,    v_month, 'snacks',     0),
    (v_dev,    v_month, 'dinner',     0),
    -- Ananya Rao: 15/14/16/15
    (v_ananya, v_month, 'breakfast', 15),
    (v_ananya, v_month, 'lunch',     14),
    (v_ananya, v_month, 'snacks',    16),
    (v_ananya, v_month, 'dinner',    15)
  ON CONFLICT (student_id, month, meal) DO NOTHING;

  -- Today's pre-used coupons (Asia/Kolkata timestamps)
  INSERT INTO public.coupons (student_id, date, meal, status, used_at, manual) VALUES
    (v_aarav,  v_today, 'breakfast', 'used', (v_today + time '08:12:00') AT TIME ZONE 'Asia/Kolkata', false),
    (v_aarav,  v_today, 'lunch',     'used', (v_today + time '13:05:00') AT TIME ZONE 'Asia/Kolkata', false),
    (v_ananya, v_today, 'snacks',    'used', (v_today + time '16:38:00') AT TIME ZONE 'Asia/Kolkata', false)
  ON CONFLICT (student_id, date, meal) DO NOTHING;
END $$;
