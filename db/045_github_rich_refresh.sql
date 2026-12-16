ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_details_attempt_at timestamptz;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_insights_attempt_at timestamptz;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_achievements_attempt_at timestamptz;
