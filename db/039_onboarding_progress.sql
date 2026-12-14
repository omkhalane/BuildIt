-- Existing unpublished workspaces can resume setup; published accounts stay complete.
ALTER TABLE portfolios ADD COLUMN onboarding_step smallint CHECK (onboarding_step BETWEEN 2 AND 4);
UPDATE portfolios SET onboarding_step=2 WHERE published IS NULL;
ALTER TABLE portfolios ALTER COLUMN onboarding_step SET DEFAULT 2;
