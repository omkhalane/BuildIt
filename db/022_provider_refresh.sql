CREATE TABLE IF NOT EXISTS provider_refresh (
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 provider text NOT NULL CHECK(provider IN ('codeforces','codewars','gitlab','dev')),
 enabled boolean NOT NULL DEFAULT false,
 attempted_at timestamptz,
 completed_at timestamptz,
 status text NOT NULL DEFAULT 'idle' CHECK(status IN ('idle','running','success','failed','changed')),
 PRIMARY KEY(github_id,provider)
);
CREATE INDEX IF NOT EXISTS provider_refresh_due ON provider_refresh(attempted_at) WHERE enabled;
