ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_app_attempted_at timestamptz;
CREATE TABLE IF NOT EXISTS scheduled_daily_budget (
 day date NOT NULL,
 kind text NOT NULL CHECK(kind IN ('refresh','status','github-app')),
 attempts integer NOT NULL CHECK(attempts>=0),
 PRIMARY KEY(day,kind)
);
