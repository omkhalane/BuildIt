-- Coarse UTC day, not request-level activity history.
ALTER TABLE account_sessions ADD COLUMN IF NOT EXISTS last_seen_on date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date;
CREATE OR REPLACE FUNCTION buildit_refresh_interval(owner text)
RETURNS interval LANGUAGE sql STABLE AS $$
 SELECT CASE WHEN EXISTS(
  SELECT 1 FROM account_sessions s WHERE s.github_id=owner
  AND s.last_seen_on >= (now() AT TIME ZONE 'UTC')::date-30
 ) THEN interval '24 hours' ELSE interval '7 days' END
$$;
