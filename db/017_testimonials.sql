CREATE TABLE IF NOT EXISTS testimonials (
 id uuid PRIMARY KEY,
 author_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 recipient_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 relationship text NOT NULL CHECK(relationship IN ('colleague','manager','client','mentor','classmate','collaborator')),
 body text NOT NULL CHECK(length(body) BETWEEN 20 AND 1000),
 created_at timestamptz NOT NULL DEFAULT now(),
 approved_at timestamptz,
 UNIQUE(author_id,recipient_id),
 CHECK(author_id<>recipient_id)
);
CREATE INDEX IF NOT EXISTS testimonials_recipient ON testimonials(recipient_id,created_at DESC);
CREATE TABLE IF NOT EXISTS testimonial_attempts (
 github_id text PRIMARY KEY REFERENCES portfolios(github_id) ON DELETE CASCADE,
 attempted_at timestamptz NOT NULL DEFAULT now()
);
