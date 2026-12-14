-- Track actual completed imports separately from rate-limit reservations.
ALTER TABLE portfolios ADD COLUMN github_import_status text NOT NULL DEFAULT 'not_started' CHECK (github_import_status IN ('not_started','running','success','error'));
ALTER TABLE portfolios ADD COLUMN github_imported_at timestamptz;
ALTER TABLE portfolios ADD COLUMN onboarding_step smallint NOT NULL DEFAULT 2 CHECK (onboarding_step BETWEEN 2 AND 5);
UPDATE portfolios p SET onboarding_step=5 WHERE published IS NOT NULL OR EXISTS (SELECT 1 FROM portfolio_versions v WHERE v.github_id=p.github_id);
