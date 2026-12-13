ALTER TABLE waka_oauth_states ADD COLUMN IF NOT EXISTS recurring boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS waka_connections (
 github_id text PRIMARY KEY REFERENCES portfolios(github_id) ON DELETE CASCADE,
 encrypted_tokens text NOT NULL,
 attempted_at timestamptz,
 completed_at timestamptz,
 status text NOT NULL DEFAULT 'idle' CHECK(status IN ('idle','success','failed','disconnect_failed')),
 enabled boolean NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS waka_refresh_due ON waka_connections(attempted_at) WHERE enabled;
