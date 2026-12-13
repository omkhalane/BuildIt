ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS activity_auto_sync boolean NOT NULL DEFAULT false;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS calendar_auto_sync boolean NOT NULL DEFAULT false;
