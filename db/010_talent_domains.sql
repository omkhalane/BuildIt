CREATE TABLE IF NOT EXISTS recruiter_access (
 github_id text PRIMARY KEY REFERENCES portfolios(github_id) ON DELETE CASCADE,
 granted_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS talent_shortlists (
 recruiter_id text NOT NULL REFERENCES recruiter_access(github_id) ON DELETE CASCADE,
 candidate_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(recruiter_id,candidate_id),
 CHECK(recruiter_id<>candidate_id)
);
CREATE TABLE IF NOT EXISTS custom_domains (
 domain text PRIMARY KEY,
 github_id text NOT NULL UNIQUE REFERENCES portfolios(github_id) ON DELETE CASCADE,
 verification_token text NOT NULL,
 verified_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 last_attempt timestamptz
);
