ALTER TABLE integration_throttles DROP CONSTRAINT IF EXISTS integration_throttles_provider_check;
ALTER TABLE integration_throttles ADD CONSTRAINT integration_throttles_provider_check CHECK(provider IN ('codeforces','dev','codewars','gitlab'));
CREATE TABLE IF NOT EXISTS portfolio_versions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portfolio_versions_owner ON portfolio_versions(github_id,id DESC);
