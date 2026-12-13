ALTER TABLE campus_members ADD COLUMN IF NOT EXISTS leaderboard_opt_in boolean NOT NULL DEFAULT false;
ALTER TABLE campus_members ADD COLUMN IF NOT EXISTS membership_attestation_requested boolean NOT NULL DEFAULT false;
ALTER TABLE campus_members ADD COLUMN IF NOT EXISTS membership_attested_at timestamptz;
