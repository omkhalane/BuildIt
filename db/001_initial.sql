CREATE TABLE IF NOT EXISTS portfolios (
 github_id text PRIMARY KEY,
 username text UNIQUE NOT NULL CHECK (username ~ '^[a-z0-9][a-z0-9_-]{2,29}$'),
 draft jsonb NOT NULL DEFAULT '{}',
 published jsonb,
 updated_at timestamptz NOT NULL DEFAULT now()
);
