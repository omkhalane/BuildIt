ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS paid_until timestamptz;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS checkout_attempt_at timestamptz;
CREATE TABLE IF NOT EXISTS career_pass_payments (
 checkout_id text PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 paid_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ai_requests (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_requests_owner ON ai_requests(github_id,created_at DESC);
