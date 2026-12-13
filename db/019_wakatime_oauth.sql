CREATE TABLE IF NOT EXISTS waka_oauth_states (
 github_id text PRIMARY KEY REFERENCES portfolios(github_id) ON DELETE CASCADE,
 state_hash text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 consumed_at timestamptz
);
