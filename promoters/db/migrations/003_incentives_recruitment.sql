-- Incentive plan: food basket for the first verified sale, cash for each further sale (see lib/incentives.ts)
CREATE TABLE incentive_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id uuid NOT NULL REFERENCES promoters(id) ON DELETE CASCADE,
  month date NOT NULL,
  verified_sales integer NOT NULL,
  basket_value_rwf integer NOT NULL DEFAULT 0,
  cash_rwf integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('approved','paid')),
  approved_by uuid REFERENCES users(id),
  approved_at timestamptz NOT NULL DEFAULT now(),
  paid_by uuid REFERENCES users(id),
  paid_at timestamptz,
  payment_ref text,
  UNIQUE (promoter_id, month)
);

-- Public applications to join the programme
CREATE TABLE promoter_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  date_of_birth date NOT NULL,
  phone text NOT NULL,
  email text,
  district text NOT NULL,
  school_or_status text,
  motivation text,
  guardian_name text,
  guardian_phone text,
  guardian_consent boolean NOT NULL DEFAULT false,
  data_consent boolean NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','shortlisted','accepted','declined')),
  reviewer_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX promoter_applications_status_idx ON promoter_applications(status, created_at DESC);
