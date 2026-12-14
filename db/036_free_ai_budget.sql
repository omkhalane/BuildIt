-- Anonymous, account-wide daily budget remains intact if a user deletes their account.
CREATE TABLE IF NOT EXISTS free_ai_budget (
 day date PRIMARY KEY,
 attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 20)
);
