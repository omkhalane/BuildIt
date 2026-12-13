ALTER TABLE linkedin_oauth_states ADD COLUMN mode text NOT NULL DEFAULT 'basic' CHECK(mode IN ('basic','portability'));
