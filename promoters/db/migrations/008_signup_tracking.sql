-- Sign-up tracking: a reference number for every application, duplicate detection on the normalised phone,
-- who reviewed it and when, and how the applicant heard about the programme.
CREATE SEQUENCE IF NOT EXISTS promoter_application_ref_seq START 1001;
ALTER TABLE promoter_applications ADD COLUMN ref text DEFAULT ('DVA-' || nextval('promoter_application_ref_seq'));
UPDATE promoter_applications SET ref = 'DVA-' || nextval('promoter_application_ref_seq') WHERE ref IS NULL;
ALTER TABLE promoter_applications ALTER COLUMN ref SET NOT NULL;
ALTER TABLE promoter_applications ADD CONSTRAINT promoter_applications_ref_key UNIQUE (ref);
ALTER TABLE promoter_applications ADD COLUMN phone_normalized text;
UPDATE promoter_applications SET phone_normalized = CASE
  WHEN regexp_replace(phone, '\D', '', 'g') ~ '^0[0-9]{9}$' THEN '250' || substr(regexp_replace(phone, '\D', '', 'g'), 2)
  ELSE regexp_replace(phone, '\D', '', 'g') END;
CREATE INDEX promoter_applications_phone_idx ON promoter_applications(phone_normalized);
ALTER TABLE promoter_applications ADD COLUMN heard_from text;
ALTER TABLE promoter_applications ADD COLUMN reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE promoter_applications ADD COLUMN reviewed_at timestamptz;
