-- New logins get a random session generation. Removing this row invalidates
-- all prior JWTs without retaining a deleted user's identity.
CREATE TABLE IF NOT EXISTS account_sessions (
 github_id text PRIMARY KEY,
 generation uuid NOT NULL
);
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_attempt_id uuid;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_browse_at timestamptz;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_attempted_at timestamptz;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_next_retry_at timestamptz;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_sync_status text NOT NULL DEFAULT 'idle' CHECK(github_sync_status IN ('idle','running','success','failed'));
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_sync_failures integer NOT NULL DEFAULT 0 CHECK(github_sync_failures BETWEEN 0 AND 8);
-- Old last_synced_at was an attempt timestamp, not evidence of success.
UPDATE portfolios SET github_attempted_at=last_synced_at,last_synced_at=NULL;
UPDATE portfolios SET onboarding_step=NULL WHERE published IS NOT NULL OR EXISTS(SELECT 1 FROM portfolio_versions v WHERE v.github_id=portfolios.github_id);
CREATE INDEX IF NOT EXISTS github_refresh_due ON portfolios(github_next_retry_at,last_synced_at) WHERE auto_sync AND suspended_at IS NULL;
