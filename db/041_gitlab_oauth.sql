CREATE TABLE IF NOT EXISTS gitlab_oauth_states (
 github_id text PRIMARY KEY REFERENCES portfolios(github_id) ON DELETE CASCADE,
 state_hash text NOT NULL,
 verifier text NOT NULL,
 session_generation uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 consumed_at timestamptz
);
