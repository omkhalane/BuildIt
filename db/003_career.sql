CREATE TABLE IF NOT EXISTS integration_throttles (
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 provider text NOT NULL CHECK(provider IN ('codeforces','dev')),
 last_attempt timestamptz NOT NULL,
 PRIMARY KEY(github_id,provider)
);
CREATE TABLE IF NOT EXISTS applications (
 id uuid PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 company text NOT NULL,
 role text NOT NULL,
 url text NOT NULL DEFAULT '',
 status text NOT NULL CHECK(status IN ('saved','applied','interview','offer','closed')),
 notes text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS applications_owner ON applications(github_id,updated_at DESC);
