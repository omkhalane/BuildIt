ALTER TABLE provider_refresh ADD COLUMN IF NOT EXISTS account_key text;
ALTER TABLE provider_refresh ADD COLUMN IF NOT EXISTS handle text;
UPDATE provider_refresh SET enabled=false WHERE account_key IS NULL OR handle IS NULL;