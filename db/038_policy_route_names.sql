-- Refuse deployment instead of silently hiding an existing public account behind a new policy route.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM portfolios WHERE username IN ('privacy','cookies','terms')) THEN
  RAISE EXCEPTION 'A policy route conflicts with an existing portfolio username; resolve the collision before deployment';
 END IF;
END $$;
ALTER TABLE portfolios ADD CONSTRAINT portfolios_policy_route_names CHECK (username NOT IN ('privacy','cookies','terms'));
