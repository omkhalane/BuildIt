CREATE INDEX IF NOT EXISTS portfolios_opt_in_search_idx ON portfolios(username) WHERE published IS NOT NULL AND suspended_at IS NULL AND published->>'searchIndexEnabled'='true';
