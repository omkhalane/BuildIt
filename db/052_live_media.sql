-- Keep inline mode until the new reader has been deployed. No breaking rewrite at migration time.
CREATE TABLE portfolio_storage_config(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 normalized boolean NOT NULL DEFAULT false
);
INSERT INTO portfolio_storage_config(singleton,normalized) VALUES(true,false);
ALTER TABLE portfolios ADD COLUMN draft_media_hashes text[] NOT NULL DEFAULT '{}',
 ADD COLUMN published_media_hashes text[] NOT NULL DEFAULT '{}';
ALTER TABLE portfolio_history_media ALTER CONSTRAINT portfolio_history_media_github_id_fkey DEFERRABLE INITIALLY DEFERRED;

CREATE FUNCTION buildit_media_resolve(owner text,image text)
RETURNS text LANGUAGE sql STABLE AS $$
 SELECT CASE WHEN image LIKE 'buildit-history-media:%'
 THEN (SELECT data_url FROM portfolio_history_media m WHERE m.github_id=owner AND m.hash=substring(image from 23))
 ELSE image END
$$;

CREATE FUNCTION buildit_media_reference(owner text,image text)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE digest text;
BEGIN
 IF image LIKE 'data:image/jpeg;base64,%' THEN
  digest := encode(sha256(convert_to(image,'UTF8')),'hex');
  INSERT INTO portfolio_history_media(github_id,hash,data_url) VALUES(owner,digest,image) ON CONFLICT DO NOTHING;
  RETURN 'buildit-history-media:'||digest;
 ELSIF image LIKE 'buildit-history-media:%' THEN
  IF buildit_media_resolve(owner,image) IS NULL THEN RAISE EXCEPTION 'Invalid owner-scoped media reference'; END IF;
 END IF;
 RETURN image;
END;
$$;

CREATE FUNCTION buildit_media_compact(owner text,value jsonb)
RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE result jsonb := value; img text; next_image text; i int; j int;
BEGIN
 IF value IS NULL THEN RETURN NULL; END IF;
 img := result->>'avatar';
 next_image := buildit_media_reference(owner,img);
 IF next_image IS DISTINCT FROM img THEN result:=jsonb_set(result,'{avatar}',to_jsonb(next_image),false); END IF;
 IF jsonb_typeof(result->'projects')='array' THEN
  FOR i IN 0..jsonb_array_length(result->'projects')-1 LOOP
   IF jsonb_typeof(result->'projects'->i->'showcase'->'screenshots')='array' THEN
    FOR j IN 0..jsonb_array_length(result->'projects'->i->'showcase'->'screenshots')-1 LOOP
     img:=result->'projects'->i->'showcase'->'screenshots'->>j;
     next_image:=buildit_media_reference(owner,img);
     IF next_image IS DISTINCT FROM img THEN result:=jsonb_set(result,ARRAY['projects',i::text,'showcase','screenshots',j::text],to_jsonb(next_image),false); END IF;
    END LOOP;
   END IF;
  END LOOP;
 END IF;
 RETURN result;
END;
$$;

CREATE FUNCTION buildit_media_hashes(value jsonb)
RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
 SELECT COALESCE(array_agg(DISTINCT substring(image from 23) ORDER BY substring(image from 23)) FILTER (WHERE image LIKE 'buildit-history-media:%'),'{}'::text[])
 FROM (
  SELECT value->>'avatar' AS image
  UNION ALL
  SELECT s.image FROM jsonb_array_elements(CASE WHEN jsonb_typeof(value->'projects')='array' THEN value->'projects' ELSE '[]'::jsonb END) p
  CROSS JOIN LATERAL jsonb_array_elements_text(CASE WHEN jsonb_typeof(p->'showcase'->'screenshots')='array' THEN p->'showcase'->'screenshots' ELSE '[]'::jsonb END) s(image)
 ) x
$$;

CREATE FUNCTION buildit_read_draft(row_value portfolios)
RETURNS jsonb LANGUAGE sql STABLE AS $$
 SELECT CASE WHEN cardinality(($1).draft_media_hashes)>0 THEN buildit_history_hydrate(($1).github_id,($1).draft) ELSE ($1).draft END
$$;
CREATE FUNCTION buildit_read_published(row_value portfolios)
RETURNS jsonb LANGUAGE sql STABLE AS $$
 SELECT CASE WHEN cardinality(($1).published_media_hashes)>0 THEN buildit_history_hydrate(($1).github_id,($1).published) ELSE ($1).published END
$$;

CREATE FUNCTION buildit_gc_portfolio_media(owner text)
RETURNS void LANGUAGE sql AS $$
 DELETE FROM portfolio_history_media m WHERE m.github_id=owner
 AND NOT EXISTS(SELECT 1 FROM portfolios p WHERE p.github_id=owner AND (m.hash=ANY(p.draft_media_hashes) OR m.hash=ANY(p.published_media_hashes)))
 AND NOT EXISTS(SELECT 1 FROM portfolio_versions v WHERE v.github_id=owner AND m.hash=ANY(v.media_hashes))
$$;

CREATE FUNCTION buildit_pack_portfolio_media()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE enabled boolean;
BEGIN
 SELECT normalized INTO enabled FROM portfolio_storage_config WHERE singleton;
 IF TG_OP='INSERT' THEN
  IF enabled THEN
   NEW.draft:=buildit_media_compact(NEW.github_id,NEW.draft);
   NEW.published:=buildit_media_compact(NEW.github_id,NEW.published);
  END IF;
  NEW.draft_media_hashes:=buildit_media_hashes(NEW.draft);
  NEW.published_media_hashes:=buildit_media_hashes(NEW.published);
 ELSE
  IF NEW.draft IS DISTINCT FROM OLD.draft THEN
   IF enabled THEN NEW.draft:=buildit_media_compact(NEW.github_id,NEW.draft); END IF;
   NEW.draft_media_hashes:=buildit_media_hashes(NEW.draft);
  END IF;
  IF NEW.published IS DISTINCT FROM OLD.published THEN
   IF enabled THEN NEW.published:=buildit_media_compact(NEW.github_id,NEW.published); END IF;
   NEW.published_media_hashes:=buildit_media_hashes(NEW.published);
  END IF;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER pack_portfolio_media BEFORE INSERT OR UPDATE OF draft,published ON portfolios FOR EACH ROW EXECUTE FUNCTION buildit_pack_portfolio_media();

CREATE FUNCTION buildit_cleanup_portfolio_media()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.draft_media_hashes IS DISTINCT FROM NEW.draft_media_hashes OR OLD.published_media_hashes IS DISTINCT FROM NEW.published_media_hashes THEN
  PERFORM buildit_gc_portfolio_media(NEW.github_id);
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER cleanup_portfolio_media AFTER UPDATE OF draft,published ON portfolios FOR EACH ROW EXECUTE FUNCTION buildit_cleanup_portfolio_media();
