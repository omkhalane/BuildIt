-- Extend owner-isolated media compaction to career and credential attachments.
CREATE OR REPLACE FUNCTION buildit_media_compact(owner text,value jsonb)
RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE result jsonb := value; img text; next_image text; i int; j int; section text;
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
 FOREACH section IN ARRAY ARRAY['experience','education','certifications'] LOOP
  IF jsonb_typeof(result->section)='array' THEN
   FOR i IN 0..jsonb_array_length(result->section)-1 LOOP
    IF jsonb_typeof(result->section->i->'media')='array' THEN
     FOR j IN 0..jsonb_array_length(result->section->i->'media')-1 LOOP
      img:=result->section->i->'media'->>j;
      next_image:=buildit_media_reference(owner,img);
      IF next_image IS DISTINCT FROM img THEN result:=jsonb_set(result,ARRAY[section,i::text,'media',j::text],to_jsonb(next_image),false); END IF;
     END LOOP;
    END IF;
   END LOOP;
  END IF;
 END LOOP;
 RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION buildit_media_hashes(value jsonb)
RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
 SELECT COALESCE(array_agg(DISTINCT substring(image from 23) ORDER BY substring(image from 23)) FILTER (WHERE image LIKE 'buildit-history-media:%'),'{}'::text[])
 FROM (
  SELECT value->>'avatar' AS image
  UNION ALL
  SELECT s.image FROM jsonb_array_elements(CASE WHEN jsonb_typeof(value->'projects')='array' THEN value->'projects' ELSE '[]'::jsonb END) p
  CROSS JOIN LATERAL jsonb_array_elements_text(CASE WHEN jsonb_typeof(p->'showcase'->'screenshots')='array' THEN p->'showcase'->'screenshots' ELSE '[]'::jsonb END) s(image)
  UNION ALL
  SELECT s.image FROM unnest(ARRAY['experience','education','certifications']) AS key(section)
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(value->key.section)='array' THEN value->key.section ELSE '[]'::jsonb END) entry
  CROSS JOIN LATERAL jsonb_array_elements_text(CASE WHEN jsonb_typeof(entry->'media')='array' THEN entry->'media' ELSE '[]'::jsonb END) s(image)
 ) x
$$;

CREATE OR REPLACE FUNCTION buildit_history_hydrate(owner text, value jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE AS $$
DECLARE result jsonb := value; img text; resolved text; project jsonb; i int; j int; section text;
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
 FOREACH section IN ARRAY ARRAY['experience','education','certifications'] LOOP
  IF jsonb_typeof(result->section)='array' THEN
   FOR i IN 0..jsonb_array_length(result->section)-1 LOOP
    IF jsonb_typeof(result->section->i->'media')='array' THEN
     FOR j IN 0..jsonb_array_length(result->section->i->'media')-1 LOOP
      img:=result->section->i->'media'->>j;
      IF img LIKE 'buildit-history-media:%' THEN
       resolved:=buildit_media_resolve(owner,img);
       IF resolved IS NULL THEN RAISE EXCEPTION 'Missing profile media'; END IF;
       result:=jsonb_set(result,ARRAY[section,i::text,'media',j::text],to_jsonb(resolved),false);
      END IF;
     END LOOP;
    END IF;
   END LOOP;
  END IF;
 END LOOP;
 RETURN result;
END;
$$;


ALTER TABLE gitlab_oauth_states ADD COLUMN return_view text NOT NULL DEFAULT 'integrations' CHECK(return_view IN ('projects','integrations'));
