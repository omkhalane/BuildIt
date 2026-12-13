CREATE TABLE IF NOT EXISTS coding_goals (
 id uuid PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 label text NOT NULL CHECK(length(label) BETWEEN 1 AND 100),
 target integer NOT NULL CHECK(target BETWEEN 1 AND 100000),
 progress integer NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100000),
 deadline date,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS notifications_seen_at timestamptz;
