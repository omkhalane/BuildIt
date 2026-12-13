CREATE TABLE IF NOT EXISTS leetcode_connections (
 github_id text PRIMARY KEY REFERENCES portfolios(github_id) ON DELETE CASCADE,
 handle text NOT NULL CHECK(handle ~ '^[a-z0-9_-]{1,50}$'),
 challenge text,
 challenge_expires_at timestamptz,
 verified_at timestamptz,
 expires_at timestamptz,
 enabled boolean NOT NULL DEFAULT false,
 attempted_at timestamptz,
 completed_at timestamptz,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','failed','expired','success'))
);
CREATE UNIQUE INDEX IF NOT EXISTS leetcode_unique_verified_handle ON leetcode_connections(handle) WHERE verified_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS leetcode_due ON leetcode_connections(attempted_at) WHERE enabled AND verified_at IS NOT NULL;
-- Retire the previous generic automatic path; manual entries remain clearly unverified.
DELETE FROM coding_refresh WHERE platform='leetcode';
