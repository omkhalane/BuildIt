-- Operator-only compatibility rollback BEFORE deploying a revision predating 044.
-- Pause publication writes and take a verified backup first; this expands storage.
BEGIN;
LOCK TABLE portfolios IN SHARE ROW EXCLUSIVE MODE;
UPDATE portfolio_versions SET snapshot=buildit_history_hydrate(github_id,snapshot),media_hashes='{}' WHERE cardinality(media_hashes)>0;
-- Keep the additive schema and media rows for safe redeploy; no destructive cleanup.
COMMIT;
