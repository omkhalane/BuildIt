ALTER TABLE tech_refresh DROP CONSTRAINT IF EXISTS tech_refresh_provider_check;
ALTER TABLE tech_refresh ADD CONSTRAINT tech_refresh_provider_check CHECK(provider IN ('stackoverflow','npm','pypi','rubygems','packagist','huggingface','pubdev','nuget','cratesio'));
CREATE TABLE tech_request_gate(provider text PRIMARY KEY,attempted_at timestamptz NOT NULL);
