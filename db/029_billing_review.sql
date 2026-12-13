ALTER TABLE career_pass_payments ADD COLUMN IF NOT EXISTS payment_intent_id text;
CREATE UNIQUE INDEX IF NOT EXISTS career_pass_intent ON career_pass_payments(payment_intent_id) WHERE payment_intent_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS billing_reviews (
 event_id text PRIMARY KEY,
 github_id text NOT NULL REFERENCES portfolios(github_id) ON DELETE CASCADE,
 payment_intent_id text NOT NULL,
 event_kind text NOT NULL CHECK(event_kind IN ('charge.refunded','charge.dispute.created','charge.dispute.closed')),
 created_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz,
 reviewer_id text,
 resolution text CHECK(resolution IN ('expire_test_pass','keep_test_pass'))
);
CREATE INDEX IF NOT EXISTS billing_review_owner ON billing_reviews(github_id) WHERE reviewed_at IS NULL;
