-- GODI 2.0 core schema. Runs inside the app's own schema (search_path set by the migrator).
-- Every personal-data table carries timestamps, provenance (source_id / is_demo) and is reachable only by the app's
-- server connection (see 002_lockdown.sql).
-- gen_random_uuid() is built into PostgreSQL 13+; no extension needed (the app role cannot create extensions).

-- ---------- Organisation, people, access ----------
CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, slug text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE roles (
  code text PRIMARY KEY, name text NOT NULL, description text NOT NULL,
  permissions text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  full_name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL REFERENCES roles(code),
  is_active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT false,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions(user_id);
CREATE TABLE api_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL, token_hash text NOT NULL UNIQUE,
  scopes text[],   -- null = the user's own permissions; e.g. {enquiries.create} for a website form or voice agent
  created_at timestamptz NOT NULL DEFAULT now(), last_used_at timestamptz, revoked_at timestamptz
);
CREATE TABLE settings (key text PRIMARY KEY, value jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid REFERENCES users(id));

-- ---------- Campaigns and sources ----------
CREATE TABLE campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  country text NOT NULL,
  audience text NOT NULL,
  programme text NOT NULL,
  price_usd numeric(10,2) NOT NULL CHECK (price_usd >= 0),
  target_discovered int NOT NULL DEFAULT 0, target_enquiries int NOT NULL DEFAULT 0, target_qualified int NOT NULL DEFAULT 0,
  target_applications int NOT NULL DEFAULT 0, target_enrolments int NOT NULL DEFAULT 0, target_revenue numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft','active','paused','closed')),
  start_date date, end_date date,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('first_party','community_event','search','external_api','referral','import')),
  url text,
  access_method text NOT NULL CHECK (access_method IN ('web_form','api','manual_import','search','partner_list','manual_entry')),
  permission_status text NOT NULL DEFAULT 'pending_review'
    CHECK (permission_status IN ('owned','licensed','partner_permission','terms_permit','pending_review','not_permitted')),
  terms_notes text,
  is_ordinary_channel boolean NOT NULL DEFAULT false, -- baseline channel (for the "does GODI beat ordinary acquisition" test)
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE source_connectors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  connector_type text NOT NULL,
  status text NOT NULL DEFAULT 'not_configured' CHECK (status IN ('operational','not_configured','manual_only','error','disabled')),
  rate_limit_per_hour int,
  last_success_at timestamptz, last_error_at timestamptz, last_error text,
  freshness_days int NOT NULL DEFAULT 30,
  user_action_required text,         -- exact step a person must take to make it operational
  config jsonb NOT NULL DEFAULT '{}', -- never secrets: secrets live in environment variables
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX source_connectors_source_idx ON source_connectors(source_id);
CREATE TABLE source_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE CASCADE,
  amount_usd numeric(12,2) NOT NULL CHECK (amount_usd >= 0),
  incurred_on date NOT NULL, description text NOT NULL,
  recorded_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- Prospects ----------
CREATE SEQUENCE prospect_ref_seq START 1001;
CREATE TABLE prospects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  campaign_id uuid NOT NULL REFERENCES campaigns(id),
  ref text NOT NULL UNIQUE DEFAULT ('G-' || nextval('prospect_ref_seq')),
  full_name text NOT NULL,
  email text, email_norm text GENERATED ALWAYS AS (lower(trim(email))) STORED,
  phone text, phone_norm text GENERATED ALWAYS AS (regexp_replace(coalesce(phone,''), '[^0-9]', '', 'g')) STORED,
  country text, city text,
  professional_role text,
  role_category text CHECK (role_category IN ('executive','manager','consultant','business_analyst','software_developer','data_analyst',
    'technology_professional','graduate','entrepreneur','industry_professional','other','unknown')) DEFAULT 'unknown',
  ai_experience text CHECK (ai_experience IN ('none','beginner','intermediate','advanced','unknown')) DEFAULT 'unknown',
  stage text NOT NULL DEFAULT 'discovered' CHECK (stage IN ('discovered','evidence_reviewed','interested','contact_permitted','contacted',
    'enquiry_received','qualified','application_submitted','payment_pending','enrolled','not_interested','not_suitable')),
  owner_user_id uuid REFERENCES users(id),
  source_id uuid NOT NULL REFERENCES sources(id),
  referral_id uuid,
  first_discovered_at timestamptz NOT NULL DEFAULT now(),
  first_contact_at timestamptz, last_interaction_at timestamptz, follow_up_at timestamptz,
  application_at timestamptz, enrolled_at timestamptz,
  lost_reason text,
  duplicate_of uuid REFERENCES prospects(id),
  is_demo boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  search tsvector GENERATED ALWAYS AS (to_tsvector('simple', coalesce(full_name,'') || ' ' || coalesce(email,'') || ' ' || coalesce(professional_role,'') || ' ' || coalesce(city,'') || ' ' || coalesce(ref,''))) STORED
);
CREATE INDEX prospects_campaign_stage_idx ON prospects(campaign_id, stage);
CREATE INDEX prospects_source_idx ON prospects(source_id);
CREATE INDEX prospects_owner_idx ON prospects(owner_user_id);
CREATE INDEX prospects_email_idx ON prospects(email_norm) WHERE email_norm <> '';
CREATE INDEX prospects_phone_idx ON prospects(phone_norm) WHERE phone_norm <> '';
CREATE INDEX prospects_search_idx ON prospects USING gin(search);
CREATE INDEX prospects_follow_up_idx ON prospects(follow_up_at) WHERE follow_up_at IS NOT NULL;
CREATE TABLE prospect_profiles (
  prospect_id uuid PRIMARY KEY REFERENCES prospects(id) ON DELETE CASCADE,
  background text, learning_objective text, reason_for_interest text, organisation_name text, profile_url text, notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- Signals and evidence ----------
CREATE TABLE evidence_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid REFERENCES prospects(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES sources(id),
  source_url text,
  evidence_type text NOT NULL CHECK (evidence_type IN ('form_submission','event_registration','webinar_registration','public_post',
    'referral','import_row','application','payment','inbound_message','staff_note')),
  excerpt text NOT NULL,
  captured_at timestamptz NOT NULL DEFAULT now(),
  observed_at timestamptz NOT NULL DEFAULT now(),  -- when the evidence happened in the world
  content_hash text NOT NULL,
  storage_path text,
  is_demo boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX evidence_prospect_idx ON evidence_records(prospect_id, observed_at DESC);
CREATE TABLE prospect_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid REFERENCES prospects(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES campaigns(id),
  evidence_id uuid REFERENCES evidence_records(id) ON DELETE CASCADE,
  signal_type text NOT NULL CHECK (signal_type IN ('ai_course_enquiry','ai_certification_enquiry','ai_career_transition','ai_architecture_interest',
    'ai_strategy_interest','ai_workshop_registration','ai_webinar_registration','ai_event_participation','professional_development_enquiry',
    'university_referral','gip_application','referral')),
  origin text NOT NULL CHECK (origin IN ('observed','model_interpretation')),
  source_id uuid NOT NULL REFERENCES sources(id),
  source_url text,
  observed_at timestamptz NOT NULL,
  evidence_excerpt text NOT NULL,
  confidence numeric(3,2) NOT NULL CHECK (confidence BETWEEN 0 AND 1),
  expires_at timestamptz NOT NULL,
  review_status text NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','rejected','needs_evidence','duplicate','outdated')),
  created_by_agent text, created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (evidence_id, signal_type, origin)
);
CREATE INDEX signals_prospect_idx ON prospect_signals(prospect_id);
CREATE INDEX signals_review_idx ON prospect_signals(review_status) WHERE review_status = 'pending';
CREATE TABLE verification_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  signal_id uuid REFERENCES prospect_signals(id) ON DELETE CASCADE,
  evidence_id uuid REFERENCES evidence_records(id) ON DELETE CASCADE,
  decision text NOT NULL CHECK (decision IN ('approve','reject','request_evidence','duplicate','outdated','permission_unavailable')),
  note text,
  reviewer_user_id uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reviews_prospect_idx ON verification_reviews(prospect_id);

-- ---------- Scoring ----------
CREATE TABLE prospect_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  pss numeric(5,2) NOT NULL CHECK (pss BETWEEN 0 AND 100),
  band text NOT NULL CHECK (band IN ('high','promising','needs_review','low')),
  model_version text NOT NULL,
  computed_by text NOT NULL CHECK (computed_by IN ('engine','human_adjustment')),
  is_current boolean NOT NULL DEFAULT true,
  reason text,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX scores_current_idx ON prospect_scores(prospect_id) WHERE is_current;
CREATE TABLE score_components (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  score_id uuid NOT NULL REFERENCES prospect_scores(id) ON DELETE CASCADE,
  component text NOT NULL CHECK (component IN ('B','I','E','F','R')),
  value numeric(5,2) NOT NULL CHECK (value BETWEEN 0 AND 100),
  weight numeric(4,2) NOT NULL,
  engine_value numeric(5,2) NOT NULL,
  reasoning text NOT NULL,
  evidence_ids uuid[] NOT NULL DEFAULT '{}',
  adjusted_by uuid REFERENCES users(id), adjusted_reason text,
  UNIQUE (score_id, component),
  -- A non-zero score must point at evidence, unless a named person adjusted it with a reason.
  CHECK (value = 0 OR cardinality(evidence_ids) > 0 OR (adjusted_by IS NOT NULL AND adjusted_reason IS NOT NULL))
);

-- ---------- Consent and contact ----------
CREATE TABLE consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('enquiry_processing','marketing')),
  granted boolean NOT NULL,
  wording_version text NOT NULL, wording_text text NOT NULL,
  source_id uuid REFERENCES sources(id), capture_method text NOT NULL,
  captured_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz,
  ip_hash text,
  recorded_by uuid REFERENCES users(id)
);
CREATE INDEX consent_prospect_idx ON consent_records(prospect_id, purpose, captured_at DESC);
CREATE TABLE contact_preferences (
  prospect_id uuid PRIMARY KEY REFERENCES prospects(id) ON DELETE CASCADE,
  preferred_channel text CHECK (preferred_channel IN ('email','phone','whatsapp','none')),
  do_not_contact boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE outreach_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('email','phone','whatsapp','in_person','other')),
  direction text NOT NULL CHECK (direction IN ('outbound','inbound')),
  purpose text NOT NULL DEFAULT 'enquiry_reply' CHECK (purpose IN ('enquiry_reply','marketing','admissions','note')),
  status text NOT NULL CHECK (status IN ('draft','pending_approval','approved','sent','rejected','logged')),
  subject text, body text NOT NULL,
  drafted_by_agent text,
  approved_by uuid REFERENCES users(id), approved_at timestamptz, sent_at timestamptz,
  created_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outreach_prospect_idx ON outreach_events(prospect_id, created_at DESC);
CREATE INDEX outreach_queue_idx ON outreach_events(status) WHERE status = 'pending_approval';

-- ---------- Admissions ----------
CREATE TABLE referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES campaigns(id),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9-]{4,24}$'),
  referrer_label text NOT NULL,             -- internal label only; never shown to referred people
  referrer_prospect_id uuid REFERENCES prospects(id) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE prospects ADD CONSTRAINT prospects_referral_fk FOREIGN KEY (referral_id) REFERENCES referrals(id) ON DELETE SET NULL;
CREATE TABLE enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES campaigns(id),
  source_id uuid NOT NULL REFERENCES sources(id),
  channel text NOT NULL CHECK (channel IN ('landing_page','api','import','manual')),
  message text,
  payload jsonb NOT NULL DEFAULT '{}',
  is_demo boolean NOT NULL DEFAULT false,
  received_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enquiries_campaign_idx ON enquiries(campaign_id, received_at);
CREATE SEQUENCE application_ref_seq START 101;
CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES campaigns(id),
  ref text NOT NULL UNIQUE DEFAULT ('APP-' || nextval('application_ref_seq')),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','accepted','rejected','withdrawn')),
  submitted_at timestamptz NOT NULL DEFAULT now(), decided_at timestamptz, decided_by uuid REFERENCES users(id),
  notes text, created_by uuid REFERENCES users(id)
);
CREATE INDEX applications_prospect_idx ON applications(prospect_id);
CREATE TABLE admissions_status (   -- full stage history of every prospect
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  from_stage text, to_stage text NOT NULL, reason text,
  changed_by uuid REFERENCES users(id), changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admissions_status_prospect_idx ON admissions_status(prospect_id, changed_at);
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES applications(id),
  amount numeric(10,2) NOT NULL CHECK (amount > 0), currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','failed','refunded')),
  method text, external_reference text,
  provider text,                               -- e.g. stripe, telr, manual
  verified_by_provider boolean NOT NULL DEFAULT false, -- true only when a signed provider notification confirmed it
  confirmed_by uuid REFERENCES users(id), confirmed_at timestamptz,
  created_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, external_reference),
  CHECK (status <> 'confirmed' OR (confirmed_at IS NOT NULL AND external_reference IS NOT NULL AND (confirmed_by IS NOT NULL OR verified_by_provider)))
);
CREATE SEQUENCE student_id_seq START 1;
CREATE TABLE enrolments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL UNIQUE DEFAULT ('GIP-AIA-' || to_char(now(),'YY') || lpad(nextval('student_id_seq')::text, 4, '0')),
  prospect_id uuid NOT NULL UNIQUE REFERENCES prospects(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES applications(id),
  payment_id uuid REFERENCES payments(id),
  basis text NOT NULL CHECK (basis IN ('confirmed_payment','admissions_authorisation')),
  authorisation_note text,
  revenue numeric(10,2) NOT NULL DEFAULT 0,
  cohort text,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  confirmed_by uuid REFERENCES users(id),           -- null only when enrolled automatically from a verified payment notification
  confirmed_automatically boolean NOT NULL DEFAULT false,
  CHECK (confirmed_by IS NOT NULL OR (confirmed_automatically AND basis = 'confirmed_payment')),
  CHECK ((basis = 'confirmed_payment' AND payment_id IS NOT NULL) OR (basis = 'admissions_authorisation' AND authorisation_note IS NOT NULL))
);

-- Nobody is "enrolled" without a confirmed payment or a recorded admissions authorisation.
CREATE FUNCTION godi_check_enrolment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.basis = 'confirmed_payment' AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.id = NEW.payment_id AND p.status = 'confirmed' AND p.prospect_id = NEW.prospect_id) THEN
    RAISE EXCEPTION 'Enrolment needs a confirmed payment for this prospect';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER enrolments_check BEFORE INSERT OR UPDATE ON enrolments FOR EACH ROW EXECUTE FUNCTION godi_check_enrolment();
CREATE FUNCTION godi_check_stage() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.stage = 'enrolled' AND NOT EXISTS (SELECT 1 FROM enrolments e WHERE e.prospect_id = NEW.id) THEN
    RAISE EXCEPTION 'A prospect can only be marked enrolled after an enrolment is recorded';
  END IF;
  IF NEW.stage IS DISTINCT FROM OLD.stage THEN NEW.updated_at := now(); END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER prospects_stage_check BEFORE UPDATE OF stage ON prospects FOR EACH ROW EXECUTE FUNCTION godi_check_stage();
-- Outbound messages need human approval, and marketing needs a current marketing consent.
CREATE FUNCTION godi_check_outreach() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ok boolean;
BEGIN
  IF NEW.direction = 'outbound' AND NEW.status = 'sent' THEN
    IF NEW.approved_by IS NULL THEN RAISE EXCEPTION 'Outbound messages must be approved by a person before sending'; END IF;
    IF EXISTS (SELECT 1 FROM contact_preferences c WHERE c.prospect_id = NEW.prospect_id AND c.do_not_contact) THEN
      RAISE EXCEPTION 'This person asked not to be contacted'; END IF;
    SELECT granted AND withdrawn_at IS NULL INTO ok FROM consent_records
      WHERE prospect_id = NEW.prospect_id AND purpose = CASE WHEN NEW.purpose = 'marketing' THEN 'marketing' ELSE 'enquiry_processing' END
      ORDER BY captured_at DESC LIMIT 1;
    IF NOT coalesce(ok, false) THEN RAISE EXCEPTION 'No current permission to contact this person for %', NEW.purpose; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER outreach_check BEFORE INSERT OR UPDATE ON outreach_events FOR EACH ROW EXECUTE FUNCTION godi_check_outreach();

-- ---------- Imports, agents, metrics, audit, retention ----------
CREATE TABLE import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES campaigns(id),
  source_id uuid NOT NULL REFERENCES sources(id),
  filename text NOT NULL,
  status text NOT NULL CHECK (status IN ('validated','imported','failed')),
  rows_total int NOT NULL DEFAULT 0, rows_imported int NOT NULL DEFAULT 0, rows_flagged int NOT NULL DEFAULT 0,
  rows_duplicate int NOT NULL DEFAULT 0, rows_rejected int NOT NULL DEFAULT 0,
  report jsonb NOT NULL DEFAULT '[]',
  created_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE agent_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent text NOT NULL CHECK (agent IN ('market_research','signal_extraction','prospect_classification','evidence_review',
    'lead_prioritisation','admissions_assistant','campaign_analytics','feedback')),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','needs_config')),
  campaign_id uuid REFERENCES campaigns(id) ON DELETE CASCADE,
  prospect_id uuid REFERENCES prospects(id) ON DELETE CASCADE,
  input jsonb NOT NULL DEFAULT '{}', output jsonb, error text,
  trigger text NOT NULL DEFAULT 'manual' CHECK (trigger IN ('manual','schedule','event','api')),
  requested_by uuid REFERENCES users(id),
  started_at timestamptz, finished_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX agent_jobs_status_idx ON agent_jobs(status, created_at);
CREATE TABLE agent_logs (
  id bigserial PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES agent_jobs(id) ON DELETE CASCADE,
  level text NOT NULL CHECK (level IN ('info','warn','error')),
  message text NOT NULL, data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX agent_logs_job_idx ON agent_logs(job_id);
CREATE TABLE campaign_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  metric_date date NOT NULL,
  discovered int NOT NULL, evidence_backed int NOT NULL, enquiries int NOT NULL, qualified int NOT NULL,
  applications int NOT NULL, enrolments int NOT NULL, revenue numeric(12,2) NOT NULL, cost numeric(12,2) NOT NULL,
  includes_demo boolean NOT NULL,
  computed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, metric_date, includes_demo)
);
CREATE TABLE agent_controls (
  agent text PRIMARY KEY, paused boolean NOT NULL DEFAULT false, updated_by uuid REFERENCES users(id), updated_at timestamptz NOT NULL DEFAULT now()
);
-- Conversations with the website AI admissions advisor (always identified to the visitor as AI).
CREATE TABLE advisor_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES campaigns(id),
  prospect_id uuid REFERENCES prospects(id) ON DELETE SET NULL,
  visitor_key text NOT NULL,
  transcript jsonb NOT NULL DEFAULT '[]',
  unanswered int NOT NULL DEFAULT 0,
  engine text NOT NULL DEFAULT 'built_in',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX advisor_conv_time_idx ON advisor_conversations(created_at);
CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY,
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_label text,
  action text NOT NULL, entity text, entity_id text, detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_entity_idx ON audit_logs(entity, entity_id, created_at);
CREATE INDEX audit_time_idx ON audit_logs(created_at DESC);
CREATE TABLE data_retention_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_ref text,
  event text NOT NULL CHECK (event IN ('deletion_request','deleted','correction','export','retention_purge','incident')),
  detail jsonb, actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Retention: expired sessions, finished agent logs after 180 days, audit after 3 years.
CREATE FUNCTION godi_purge_expired() RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE s int; l int; a int;
BEGIN
  DELETE FROM sessions WHERE expires_at < now(); GET DIAGNOSTICS s = ROW_COUNT;
  DELETE FROM agent_logs WHERE created_at < now() - interval '180 days'; GET DIAGNOSTICS l = ROW_COUNT;
  DELETE FROM advisor_conversations WHERE prospect_id IS NULL AND created_at < now() - interval '90 days';
  -- Enquiries that never became students: deleted 24 months after the last interaction (privacy notice).
  WITH gone AS (DELETE FROM prospects WHERE stage <> 'enrolled' AND coalesce(last_interaction_at, created_at) < now() - interval '24 months' RETURNING ref)
  INSERT INTO data_retention_events(prospect_ref, event, detail) SELECT ref, 'retention_purge', '{"rule":"24 months after last interaction"}' FROM gone;
  DELETE FROM audit_logs WHERE created_at < now() - interval '3 years'; GET DIAGNOSTICS a = ROW_COUNT;
  INSERT INTO data_retention_events(event, detail) VALUES ('retention_purge', jsonb_build_object('sessions', s, 'agent_logs', l, 'audit_logs', a));
  RETURN jsonb_build_object('sessions', s, 'agent_logs', l, 'audit_logs', a);
END $$;
