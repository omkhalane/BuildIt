ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_sync_error_code text CHECK (github_sync_error_code ~ '^[A-Z0-9_]{1,64}$');
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_app_import_status text CHECK (github_app_import_status IN ('running','success','failed'));
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_app_error_code text CHECK (github_app_error_code ~ '^[A-Z0-9_]{1,64}$');
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_app_attempted_at timestamptz;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_app_imported_count integer CHECK (github_app_imported_count BETWEEN 0 AND 500);
