ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS last_synced_at timestamptz;
CREATE TABLE IF NOT EXISTS inquiries (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 sender_name text NOT NULL,
 sender_email text NOT NULL,
 message text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 read_at timestamptz
);
CREATE INDEX IF NOT EXISTS inquiries_owner_created ON inquiries(github_id,created_at DESC);
