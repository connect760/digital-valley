-- Digital Valley Academy · Promoter Operating System
-- Migration 001: core schema (PostgreSQL 14+). UUID keys, FKs, indexes.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('promoter','supervisor','manager','verifier','safeguarding_lead','admin')),
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en','rw')),
  is_active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT false,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE supervisors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  department_id uuid REFERENCES departments(id),
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE promoters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  date_of_birth date NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','exited')),
  joined_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE promoter_profiles (
  promoter_id uuid PRIMARY KEY REFERENCES promoters(id) ON DELETE CASCADE,
  district text,
  phone text,
  guardian_name text,
  guardian_phone text,
  guardian_consent boolean NOT NULL DEFAULT false,
  school_schedule text,
  learning_level text NOT NULL DEFAULT 'starter' CHECK (learning_level IN ('starter','developing','confident','advanced')),
  strengths text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE promoter_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  supervisor_id uuid REFERENCES supervisors(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE team_members (
  team_id uuid NOT NULL REFERENCES promoter_teams(id) ON DELETE CASCADE,
  promoter_id uuid NOT NULL UNIQUE REFERENCES promoters(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (team_id, promoter_id)
);
-- Max five members per team
CREATE FUNCTION enforce_team_size() RETURNS trigger AS $$
BEGIN
  IF (SELECT count(*) FROM team_members WHERE team_id = NEW.team_id) >= 5 THEN
    RAISE EXCEPTION 'A team can have at most five members';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql SET search_path = promoters, public;
CREATE TRIGGER team_size BEFORE INSERT ON team_members FOR EACH ROW EXECUTE FUNCTION enforce_team_size();

CREATE TABLE leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text NOT NULL UNIQUE,
  parent_name text NOT NULL,
  phone text,
  phone_normalized text,
  email text,
  email_normalized text,
  preferred_channel text NOT NULL DEFAULT 'whatsapp' CHECK (preferred_channel IN ('whatsapp','phone','sms','email','in_person')),
  student_grade text,
  location text,
  source text NOT NULL DEFAULT 'personal_network',
  assigned_promoter_id uuid REFERENCES promoters(id),
  shared_with_team boolean NOT NULL DEFAULT false,
  enquiry_date date NOT NULL DEFAULT current_date,
  follow_up_date date,
  status text NOT NULL DEFAULT 'new_enquiry' CHECK (status IN ('prospect','new_enquiry','contacted','interested','qualified','application_started','documents_verified','enrolled','follow_up_required','not_interested')),
  consent_given boolean NOT NULL DEFAULT false,
  notes text,
  created_by uuid REFERENCES users(id),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX leads_promoter_idx ON leads(assigned_promoter_id);
CREATE INDEX leads_status_idx ON leads(status);
CREATE INDEX leads_phone_idx ON leads(phone_normalized);
CREATE INDEX leads_email_idx ON leads(email_normalized);
CREATE INDEX leads_followup_idx ON leads(follow_up_date);

CREATE TABLE lead_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  promoter_id uuid NOT NULL REFERENCES promoters(id),
  assigned_by uuid REFERENCES users(id),
  assigned_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lead_assignments_lead_idx ON lead_assignments(lead_id);

CREATE TABLE lead_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES users(id),
  kind text NOT NULL,
  detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lead_activities_lead_idx ON lead_activities(lead_id, created_at DESC);

CREATE TABLE campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('facebook','instagram','whatsapp','video','poster','brochure','email','community','referral')),
  objective text NOT NULL,
  audience text NOT NULL,
  budget_rwf integer NOT NULL DEFAULT 0 CHECK (budget_rwf >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending_approval','approved','rejected','completed')),
  owner_promoter_id uuid REFERENCES promoters(id),
  team_id uuid REFERENCES promoter_teams(id),
  leads_generated integer NOT NULL DEFAULT 0,
  verified_enrolments integer NOT NULL DEFAULT 0,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX campaigns_owner_idx ON campaigns(owner_promoter_id);

CREATE TABLE campaign_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  kind text NOT NULL,
  body text NOT NULL,
  generated_by text NOT NULL DEFAULT 'ai_cso',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE promoter_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id uuid NOT NULL REFERENCES promoters(id) ON DELETE CASCADE,
  title text NOT NULL,
  detail text,
  category text NOT NULL DEFAULT 'sales' CHECK (category IN ('sales','follow_up','training','content','admin')),
  due_date date,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','skipped')),
  source text NOT NULL DEFAULT 'ai_cso' CHECK (source IN ('ai_cso','supervisor','self')),
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tasks_promoter_idx ON promoter_tasks(promoter_id, status, due_date);

CREATE TABLE sales_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id uuid NOT NULL REFERENCES promoters(id) ON DELETE CASCADE,
  month date NOT NULL,
  target integer NOT NULL CHECK (target >= 0),
  UNIQUE (promoter_id, month)
);

CREATE TABLE student_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_ref text NOT NULL UNIQUE,
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  promoter_id uuid REFERENCES promoters(id),
  student_name text NOT NULL,
  student_grade text,
  guardian_phone_normalized text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','verified','rejected','duplicate')),
  source text NOT NULL CHECK (source IN ('academy_api','demo')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  status_note text
);
CREATE INDEX applications_promoter_idx ON student_applications(promoter_id, status);

CREATE TABLE enrolments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL UNIQUE REFERENCES student_applications(id),
  promoter_id uuid REFERENCES promoters(id),
  month date NOT NULL,
  verified_by text NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now(),
  is_demo boolean NOT NULL DEFAULT false
);
CREATE INDEX enrolments_month_idx ON enrolments(month, promoter_id);

CREATE TABLE training_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seq integer NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  title_rw text,
  summary text NOT NULL,
  lesson text NOT NULL,
  quiz jsonb NOT NULL DEFAULT '[]'::jsonb,
  junior_required boolean NOT NULL DEFAULT true
);

CREATE TABLE training_progress (
  promoter_id uuid NOT NULL REFERENCES promoters(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES training_modules(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed')),
  best_score integer,
  attempts integer NOT NULL DEFAULT 0,
  completed_at timestamptz,
  PRIMARY KEY (promoter_id, module_id)
);

CREATE TABLE ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id uuid NOT NULL REFERENCES promoters(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  retain_until timestamptz NOT NULL DEFAULT now() + interval '365 days'
);
CREATE INDEX ai_conversations_promoter_idx ON ai_conversations(promoter_id);

CREATE TABLE ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('promoter','ai_cso')),
  content text NOT NULL,
  intent text,
  engine text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_messages_conv_idx ON ai_messages(conversation_id, created_at);

CREATE TABLE ai_action_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id uuid NOT NULL REFERENCES promoters(id) ON DELETE CASCADE,
  month date NOT NULL,
  summary text NOT NULL,
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_coaching_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id uuid NOT NULL REFERENCES promoters(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('intervention','weekly_assessment','celebration','training')),
  summary text NOT NULL,
  recommendation text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX coaching_promoter_idx ON ai_coaching_records(promoter_id, created_at DESC);

CREATE TABLE ai_execution_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id uuid REFERENCES promoters(id) ON DELETE SET NULL,
  intent text NOT NULL,
  actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  engine text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('campaign','outreach','budget','data_access')),
  entity text NOT NULL,
  entity_id uuid NOT NULL,
  summary text NOT NULL,
  requested_by uuid REFERENCES users(id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  decided_by uuid REFERENCES users(id),
  decided_at timestamptz,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX approvals_status_idx ON approvals(status);

CREATE TABLE consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES leads(id) ON DELETE CASCADE,
  promoter_id uuid REFERENCES promoters(id) ON DELETE CASCADE,
  subject text NOT NULL CHECK (subject IN ('parent_contact','guardian_participation')),
  granted boolean NOT NULL,
  method text NOT NULL,
  recorded_by uuid REFERENCES users(id),
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE safeguarding_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid REFERENCES users(id),
  about_promoter_id uuid REFERENCES promoters(id),
  category text NOT NULL CHECK (category IN ('wellbeing','harassment','unsafe_contact','pressure','data_concern','other')),
  urgency text NOT NULL DEFAULT 'normal' CHECK (urgency IN ('normal','urgent')),
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','resolved')),
  handler_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY,
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity text,
  entity_id text,
  detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_created_idx ON audit_logs(created_at DESC);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications(user_id, read_at);

-- Retention policy: run daily (e.g. pg_cron or scheduled job)
CREATE FUNCTION purge_expired_records() RETURNS void AS $$
BEGIN
  DELETE FROM sessions WHERE expires_at < now();
  DELETE FROM ai_conversations WHERE retain_until < now();
  DELETE FROM notifications WHERE read_at < now() - interval '90 days';
  DELETE FROM audit_logs WHERE created_at < now() - interval '3 years';
END $$ LANGUAGE plpgsql SET search_path = promoters, public;
