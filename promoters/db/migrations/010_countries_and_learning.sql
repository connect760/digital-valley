-- Pan-African programme: up to 50 promoters (10 teams of five) per African country.
-- Existing records are Rwandan. Country = ISO 3166-1 alpha-2 code.
ALTER TABLE promoter_applications ADD COLUMN country text NOT NULL DEFAULT 'RW' CHECK (country ~ '^[A-Z]{2}$');
ALTER TABLE promoters ADD COLUMN country text NOT NULL DEFAULT 'RW' CHECK (country ~ '^[A-Z]{2}$');
ALTER TABLE promoter_teams ADD COLUMN country text NOT NULL DEFAULT 'RW' CHECK (country ~ '^[A-Z]{2}$');
CREATE INDEX promoter_applications_country_idx ON promoter_applications(country, status);
CREATE INDEX promoters_country_idx ON promoters(country, status);
-- Training Academy v2: structured, interactive lesson content (sections, scenario, phrases, practice, takeaways).
ALTER TABLE training_modules ADD COLUMN content jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE training_progress ADD COLUMN scenario_done boolean NOT NULL DEFAULT false;
