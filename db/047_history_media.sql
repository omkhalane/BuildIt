-- Additive content-addressed history storage. Existing inline snapshots remain readable.
CREATE TABLE IF NOT EXISTS portfolio_history_media (
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 hash text NOT NULL CHECK(hash ~ '^[a-f0-9]{64}$'),
 data_url text NOT NULL CHECK(length(data_url)<=200000 AND data_url LIKE 'data:image/jpeg;base64,%'),
 PRIMARY KEY(github_id,hash)
);
ALTER TABLE portfolio_versions ADD COLUMN IF NOT EXISTS media_hashes text[] NOT NULL DEFAULT '{}';
-- Reconstruct historical media within the same SQL statement/snapshot, including during export.
CREATE OR REPLACE FUNCTION buildit_history_hydrate(owner text, value jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE AS $$
DECLARE result jsonb := value; img text; resolved text; project jsonb; i int; j int;
BEGIN
 img := result->>'avatar';
 IF img LIKE 'buildit-history-media:%' THEN
  SELECT data_url INTO resolved FROM portfolio_history_media WHERE github_id=owner AND hash=substring(img from 23);
  IF resolved IS NULL THEN RAISE EXCEPTION 'Missing historical media'; END IF;
  result := jsonb_set(result,'{avatar}',to_jsonb(resolved),false);
 END IF;
 IF jsonb_typeof(result->'projects')='array' THEN
  FOR i IN 0..jsonb_array_length(result->'projects')-1 LOOP
   project := result->'projects'->i;
   IF jsonb_typeof(project->'showcase'->'screenshots')='array' THEN
    FOR j IN 0..jsonb_array_length(project->'showcase'->'screenshots')-1 LOOP
     img := project->'showcase'->'screenshots'->>j;
     IF img LIKE 'buildit-history-media:%' THEN
      SELECT data_url INTO resolved FROM portfolio_history_media WHERE github_id=owner AND hash=substring(img from 23);
      IF resolved IS NULL THEN RAISE EXCEPTION 'Missing historical media'; END IF;
      result := jsonb_set(result,ARRAY['projects',i::text,'showcase','screenshots',j::text],to_jsonb(resolved),false);
     END IF;
    END LOOP;
   END IF;
  END LOOP;
 END IF;
 RETURN result;
END;
$$;
