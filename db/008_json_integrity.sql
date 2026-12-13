-- Repair JSON strings from older postgres.js parameter serialization.
UPDATE portfolios SET draft=(draft #>> '{}')::jsonb WHERE jsonb_typeof(draft)='string';
UPDATE portfolios SET published=(published #>> '{}')::jsonb WHERE jsonb_typeof(published)='string';
ALTER TABLE portfolios ADD CONSTRAINT portfolios_draft_object CHECK(jsonb_typeof(draft)='object');
ALTER TABLE portfolios ADD CONSTRAINT portfolios_published_object CHECK(published IS NULL OR jsonb_typeof(published)='object');
