CREATE TABLE IF NOT EXISTS coding_refresh (
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 platform text NOT NULL CHECK(platform IN ('leetcode','codechef','atcoder','hackerrank','gfg','code360')),
 handle text NOT NULL CHECK(handle ~ '^[A-Za-z0-9_-]{1,50}$'),
 enabled boolean NOT NULL DEFAULT false,
 attempted_at timestamptz,
 completed_at timestamptz,
 status text NOT NULL DEFAULT 'idle' CHECK(status IN ('idle','running','success','failed','changed')),
 PRIMARY KEY(github_id,platform)
);
CREATE INDEX IF NOT EXISTS coding_refresh_due ON coding_refresh(attempted_at) WHERE enabled;
CREATE TABLE IF NOT EXISTS coding_provider_budget (platform text PRIMARY KEY,last_attempt timestamptz NOT NULL);
