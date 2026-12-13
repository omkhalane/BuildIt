ALTER TABLE tech_refresh DROP CONSTRAINT IF EXISTS tech_refresh_provider_check;
ALTER TABLE tech_refresh ADD CONSTRAINT tech_refresh_provider_check CHECK(provider IN ('stackoverflow','npm','pypi','rubygems','packagist','huggingface','pubdev','nuget'));
