CREATE TABLE IF NOT EXISTS daily_metrics (
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 day date NOT NULL DEFAULT CURRENT_DATE,
 kind text NOT NULL CHECK(kind IN ('profile_view','resume_view')),
 count integer NOT NULL DEFAULT 0 CHECK(count BETWEEN 0 AND 100000),
 PRIMARY KEY(github_id,day,kind)
);
CREATE INDEX IF NOT EXISTS portfolios_discoverable ON portfolios(username) WHERE published->>'discoverable'='true';
