-- Durable coalesced refresh intent, not a copy of private webhook payloads.
ALTER TABLE portfolios ADD COLUMN IF NOT EXISTS github_event_at timestamptz;
CREATE INDEX IF NOT EXISTS github_event_due_idx ON portfolios(github_event_at) WHERE auto_sync AND suspended_at IS NULL AND github_event_at IS NOT NULL;
CREATE TABLE IF NOT EXISTS github_webhook_deliveries (
 delivery_id uuid PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 received_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS github_webhook_received_idx ON github_webhook_deliveries(received_at);
-- Membership lookups used in dashboard navigation and social proofs.
CREATE INDEX IF NOT EXISTS campus_members_account_idx ON campus_members(github_id);
CREATE INDEX IF NOT EXISTS campuses_owner_idx ON campuses(owner_id);
