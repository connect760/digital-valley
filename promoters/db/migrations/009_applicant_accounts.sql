-- Applicants get their own login at sign-up (phone or email + the password they choose) so they can follow
-- their application. When a manager accepts them, the same account becomes the promoter account.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('applicant','promoter','supervisor','manager','verifier','safeguarding_lead','admin'));
ALTER TABLE promoter_applications ADD COLUMN user_id uuid REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX promoter_applications_user_idx ON promoter_applications(user_id);
ALTER TABLE promoter_applications ADD COLUMN email_sent_at timestamptz;
