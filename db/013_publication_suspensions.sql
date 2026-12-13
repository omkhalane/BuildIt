-- Keep moderation holds on the stable authenticated identity even after data deletion.
CREATE TABLE IF NOT EXISTS publication_suspensions (
 github_id text PRIMARY KEY,
 suspended_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO publication_suspensions(github_id,suspended_at) SELECT github_id,suspended_at FROM portfolios WHERE suspended_at IS NOT NULL ON CONFLICT DO NOTHING;
