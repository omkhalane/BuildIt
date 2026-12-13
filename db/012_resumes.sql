CREATE TABLE IF NOT EXISTS resume_variants (
 id uuid PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 label text NOT NULL CHECK(length(label) BETWEEN 1 AND 100),
 config jsonb NOT NULL CHECK(jsonb_typeof(config)='object'),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS resume_variants_owner ON resume_variants(github_id,updated_at DESC);
