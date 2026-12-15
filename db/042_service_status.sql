CREATE TABLE IF NOT EXISTS service_status_samples (
 service text NOT NULL,
 checked_at timestamptz NOT NULL DEFAULT now(),
 healthy boolean NOT NULL,
 latency_ms integer NOT NULL CHECK(latency_ms>=0),
 PRIMARY KEY(service,checked_at)
);
CREATE INDEX IF NOT EXISTS service_status_samples_recent ON service_status_samples(checked_at);
