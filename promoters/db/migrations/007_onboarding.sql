-- Real onboarding: link an accepted application to the promoter account created from it,
-- and make new accounts change their temporary password at first sign-in.
ALTER TABLE promoter_applications ADD COLUMN promoter_id uuid REFERENCES promoters(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN must_change_password boolean NOT NULL DEFAULT false;
