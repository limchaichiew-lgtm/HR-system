-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ADMINS
-- ============================================================
CREATE TABLE IF NOT EXISTS admins (
  id uuid PRIMARY KEY,  -- matches auth.users.id
  email text NOT NULL,
  name text NOT NULL
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read their own record" ON admins
  FOR SELECT USING (auth.uid() = id);

-- ============================================================
-- DRIVERS
-- ============================================================
CREATE TABLE IF NOT EXISTS drivers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  phone_number text UNIQUE NOT NULL,
  monthly_salary numeric(10,2) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Drivers can read their own record (matched by phone = auth user phone)
CREATE POLICY "Driver reads own record" ON drivers
  FOR SELECT USING (phone_number = (SELECT phone FROM auth.users WHERE id = auth.uid()));

-- Admins can do everything
CREATE POLICY "Admin full access on drivers" ON drivers
  FOR ALL USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- ============================================================
-- ATTENDANCE
-- ============================================================
CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id uuid NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  date date NOT NULL,
  clock_in_at timestamptz NOT NULL,
  clock_out_at timestamptz,
  clock_in_lat numeric(10,6) NOT NULL,
  clock_in_lng numeric(10,6) NOT NULL,
  clock_out_lat numeric(10,6),
  clock_out_lng numeric(10,6),
  is_public_holiday boolean NOT NULL DEFAULT false,
  hours_worked numeric(5,2) GENERATED ALWAYS AS (
    CASE WHEN clock_out_at IS NOT NULL
      THEN ROUND(EXTRACT(EPOCH FROM (clock_out_at - clock_in_at)) / 3600.0, 2)
      ELSE NULL
    END
  ) STORED,
  ot_hours numeric(5,2) GENERATED ALWAYS AS (
    CASE WHEN clock_out_at IS NOT NULL
      THEN GREATEST(0, ROUND(EXTRACT(EPOCH FROM (clock_out_at - clock_in_at)) / 3600.0, 2) - 8)
      ELSE NULL
    END
  ) STORED,
  UNIQUE(driver_id, date)
);

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Driver reads own attendance" ON attendance
  FOR SELECT USING (driver_id IN (
    SELECT id FROM drivers WHERE phone_number = (SELECT phone FROM auth.users WHERE id = auth.uid())
  ));

CREATE POLICY "Driver inserts own attendance" ON attendance
  FOR INSERT WITH CHECK (driver_id IN (
    SELECT id FROM drivers WHERE phone_number = (SELECT phone FROM auth.users WHERE id = auth.uid())
  ));

CREATE POLICY "Driver updates own attendance" ON attendance
  FOR UPDATE USING (driver_id IN (
    SELECT id FROM drivers WHERE phone_number = (SELECT phone FROM auth.users WHERE id = auth.uid())
  ));

CREATE POLICY "Admin full access on attendance" ON attendance
  FOR ALL USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- ============================================================
-- ALLOWANCES
-- ============================================================
CREATE TABLE IF NOT EXISTS allowances (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id uuid NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  date date NOT NULL,
  type text NOT NULL CHECK (type IN ('meal','overnight','transport','handphone','custom')),
  description text,
  amount numeric(10,2) NOT NULL,
  receipt_url text,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('approved','rejected')),
  rejection_reason text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES admins(id)
);

ALTER TABLE allowances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Driver reads own allowances" ON allowances
  FOR SELECT USING (driver_id IN (
    SELECT id FROM drivers WHERE phone_number = (SELECT phone FROM auth.users WHERE id = auth.uid())
  ));

CREATE POLICY "Driver inserts own allowances" ON allowances
  FOR INSERT WITH CHECK (driver_id IN (
    SELECT id FROM drivers WHERE phone_number = (SELECT phone FROM auth.users WHERE id = auth.uid())
  ));

CREATE POLICY "Admin full access on allowances" ON allowances
  FOR ALL USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- ============================================================
-- LEAVE REQUESTS
-- ============================================================
CREATE TABLE IF NOT EXISTS leave_requests (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id uuid NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  date date NOT NULL,
  type text NOT NULL DEFAULT 'unpaid',
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(driver_id, date)
);

ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Driver reads own leaves" ON leave_requests
  FOR SELECT USING (driver_id IN (
    SELECT id FROM drivers WHERE phone_number = (SELECT phone FROM auth.users WHERE id = auth.uid())
  ));

CREATE POLICY "Driver inserts own leaves" ON leave_requests
  FOR INSERT WITH CHECK (driver_id IN (
    SELECT id FROM drivers WHERE phone_number = (SELECT phone FROM auth.users WHERE id = auth.uid())
  ));

CREATE POLICY "Admin full access on leave_requests" ON leave_requests
  FOR ALL USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- ============================================================
-- PUBLIC HOLIDAYS
-- ============================================================
CREATE TABLE IF NOT EXISTS public_holidays (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  date date UNIQUE NOT NULL,
  name text NOT NULL
);

ALTER TABLE public_holidays ENABLE ROW LEVEL SECURITY;

-- Everyone can read holidays
CREATE POLICY "Public read on holidays" ON public_holidays
  FOR SELECT USING (true);

CREATE POLICY "Admin full access on holidays" ON public_holidays
  FOR ALL USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- ============================================================
-- PAYROLL RUNS
-- ============================================================
CREATE TABLE IF NOT EXISTS payroll_runs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id uuid NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  month int NOT NULL CHECK (month BETWEEN 1 AND 12),
  year int NOT NULL,
  base_salary numeric(10,2) NOT NULL,
  working_days int NOT NULL,
  unpaid_leave_days int NOT NULL DEFAULT 0,
  leave_deduction numeric(10,2) NOT NULL DEFAULT 0,
  ot_hours numeric(6,2) NOT NULL DEFAULT 0,
  ot_amount numeric(10,2) NOT NULL DEFAULT 0,
  allowances_total numeric(10,2) NOT NULL DEFAULT 0,
  gross_pay numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','finalized')),
  generated_at timestamptz NOT NULL DEFAULT now(),
  finalized_at timestamptz,
  UNIQUE(driver_id, month, year)
);

ALTER TABLE payroll_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin full access on payroll_runs" ON payroll_runs
  FOR ALL USING (EXISTS (SELECT 1 FROM admins WHERE id = auth.uid()));

-- ============================================================
-- STORAGE BUCKET (run separately in Supabase dashboard)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('receipts', 'receipts', false);
