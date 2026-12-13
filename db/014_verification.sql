CREATE TABLE IF NOT EXISTS account_challenges (
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 provider text NOT NULL CHECK(provider IN ('codeforces','codewars','gitlab','dev')),
 handle text NOT NULL,
 account_key text NOT NULL,
 code text NOT NULL,
 expires_at timestamptz NOT NULL,
 last_attempt timestamptz,
 PRIMARY KEY(github_id,provider)
);
CREATE TABLE IF NOT EXISTS account_verifications (
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 provider text NOT NULL CHECK(provider IN ('codeforces','codewars','gitlab','dev')),
 handle text NOT NULL,
 account_key text NOT NULL,
 verified_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 PRIMARY KEY(github_id,provider),
 UNIQUE(provider,account_key)
);
