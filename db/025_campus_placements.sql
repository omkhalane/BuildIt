CREATE TABLE IF NOT EXISTS campus_opportunities (
 id uuid PRIMARY KEY,
 campus_id uuid NOT NULL REFERENCES campuses(id) ON DELETE CASCADE,
 employer text NOT NULL CHECK(length(employer) BETWEEN 1 AND 120),
 role text NOT NULL CHECK(length(role) BETWEEN 1 AND 120),
 description text NOT NULL CHECK(length(description)<=2000),
 url text NOT NULL CHECK(length(url)<=2048),
 deadline date,
 closed boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id,campus_id)
);
CREATE TABLE IF NOT EXISTS campus_applications (
 opportunity_id uuid NOT NULL,
 campus_id uuid NOT NULL,
 github_id text NOT NULL,
 status text NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','shortlisted','interview','offer','closed')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(opportunity_id,github_id),
 FOREIGN KEY(opportunity_id,campus_id) REFERENCES campus_opportunities(id,campus_id) ON DELETE CASCADE,
 FOREIGN KEY(campus_id,github_id) REFERENCES campus_members(campus_id,github_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS campus_opportunity_list ON campus_opportunities(campus_id,created_at DESC);
