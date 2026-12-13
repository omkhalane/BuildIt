CREATE TABLE IF NOT EXISTS campuses (
 id uuid PRIMARY KEY,
 name text NOT NULL CHECK(length(name) BETWEEN 1 AND 160),
 owner_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS campus_members (
 campus_id uuid NOT NULL REFERENCES campuses(id) ON DELETE CASCADE,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 joined_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(campus_id,github_id)
);
CREATE TABLE IF NOT EXISTS campus_invites (
 token_hash text PRIMARY KEY,
 campus_id uuid NOT NULL REFERENCES campuses(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL,
 remaining integer NOT NULL CHECK(remaining BETWEEN 0 AND 500),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS profile_reports (
 id uuid PRIMARY KEY,
 reporter_id text REFERENCES portfolios(github_id) ON DELETE SET NULL,
 target_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 reason text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 resolved_at timestamptz,
 resolution text
);
CREATE INDEX IF NOT EXISTS reports_reporter ON profile_reports(reporter_id,created_at DESC);
