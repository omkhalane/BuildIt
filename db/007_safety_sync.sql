ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS suspended_at timestamptz;
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS auto_sync boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS moderation_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id text NOT NULL,
 target_id text NOT NULL,
 action text NOT NULL CHECK(action IN ('suspend','restore')),
 created_at timestamptz NOT NULL DEFAULT now()
);
