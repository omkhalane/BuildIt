CREATE TABLE IF NOT EXISTS credential_reviews (
 id uuid PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('employment','education','certification')),
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 160),
 issuer text NOT NULL CHECK(length(issuer) BETWEEN 1 AND 160),
 evidence_url text NOT NULL CHECK(length(evidence_url)<=2048),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewed','declined')),
 reviewer_id text REFERENCES portfolios(github_id) ON DELETE SET NULL,
 reviewed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS credential_review_queue ON credential_reviews(status,created_at);
