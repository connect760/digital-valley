-- Under-18 participation consent can come from a parent/guardian OR a referring community leader.
ALTER TABLE promoter_profiles ADD COLUMN consent_type text CHECK (consent_type IN ('guardian','community_leader'));
UPDATE promoter_profiles SET consent_type = 'guardian' WHERE guardian_consent;
ALTER TABLE promoter_applications ADD COLUMN consent_type text CHECK (consent_type IN ('guardian','community_leader'));
ALTER TABLE consent_records DROP CONSTRAINT IF EXISTS consent_records_method_check;
