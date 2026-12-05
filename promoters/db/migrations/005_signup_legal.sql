-- Record which legal documents an applicant accepted (and which version)
ALTER TABLE promoter_applications ADD COLUMN legal_version text;
ALTER TABLE promoter_applications ADD COLUMN accepted_terms boolean NOT NULL DEFAULT false;
ALTER TABLE promoter_applications ADD COLUMN accepted_safeguarding boolean NOT NULL DEFAULT false;
ALTER TABLE promoter_applications ADD COLUMN accepted_at timestamptz;
