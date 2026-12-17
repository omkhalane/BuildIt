-- One recoverable lease per scheduled adapter; individual adapter tables retain
-- account-specific attempts, opt-in and identity state.
CREATE TABLE IF NOT EXISTS scheduled_refresh_runs (
 provider text PRIMARY KEY CHECK(provider IN ('github','providers','coding','activity','waka','tech','leetcode','status')),
 lease_id uuid NOT NULL,
 lease_until timestamptz NOT NULL,
 started_at timestamptz NOT NULL,
 finished_at timestamptz,
 attempted integer CHECK(attempted>=0),
 completed integer CHECK(completed>=0 AND completed<=attempted),
 failed boolean NOT NULL DEFAULT false
);
