-- Unified due-work eligibility; provider-specific claim locks remain authoritative.
CREATE VIEW buildit_refresh_candidates AS
SELECT 'github'::text AS adapter,p.github_id,''::text AS subject,p.github_attempted_at AS attempted_at
FROM portfolios p WHERE p.auto_sync AND p.suspended_at IS NULL
AND NOT EXISTS(SELECT 1 FROM publication_suspensions h WHERE h.github_id=p.github_id)
AND (p.github_event_at IS NOT NULL OR p.last_synced_at IS NULL OR p.last_synced_at<now()-CASE WHEN p.published IS NOT NULL THEN interval '24 hours' ELSE buildit_refresh_interval(p.github_id) END)
AND (p.github_next_retry_at IS NULL OR p.github_next_retry_at<=now())
AND (p.github_attempted_at IS NULL OR p.github_attempted_at<now()-interval '15 minutes')
UNION ALL
SELECT 'activity',p.github_id,'events',p.activity_attempt_at FROM portfolios p
WHERE p.suspended_at IS NULL AND p.activity_auto_sync
AND (p.activity_attempt_at IS NULL OR p.activity_attempt_at<now()-buildit_refresh_interval(p.github_id))
UNION ALL
SELECT 'activity',p.github_id,'calendar',p.calendar_attempt_at FROM portfolios p
WHERE p.suspended_at IS NULL AND p.calendar_auto_sync
AND (p.calendar_attempt_at IS NULL OR p.calendar_attempt_at<now()-buildit_refresh_interval(p.github_id))
UNION ALL
SELECT 'providers',r.github_id,r.provider,r.attempted_at FROM provider_refresh r JOIN portfolios p ON p.github_id=r.github_id
WHERE r.enabled AND p.suspended_at IS NULL AND p.draft->'external'->r.provider->>'accountKey'=r.account_key
AND lower(p.draft->'external'->r.provider->>'handle')=lower(r.handle)
AND (r.attempted_at IS NULL OR r.attempted_at<now()-buildit_refresh_interval(r.github_id))
UNION ALL
SELECT 'coding',r.github_id,r.platform,r.attempted_at FROM coding_refresh r JOIN portfolios p ON p.github_id=r.github_id
WHERE r.enabled AND p.suspended_at IS NULL AND r.platform<>'leetcode'
AND (r.attempted_at IS NULL OR r.attempted_at<now()-CASE WHEN r.status='failed' THEN interval '1 hour' ELSE buildit_refresh_interval(r.github_id) END)
UNION ALL
SELECT 'waka',p.github_id,'',w.attempted_at FROM portfolios p JOIN waka_connections w ON w.github_id=p.github_id
WHERE w.enabled AND p.suspended_at IS NULL
AND (w.attempted_at IS NULL OR w.attempted_at<now()-CASE WHEN w.status='failed' THEN interval '1 hour' ELSE buildit_refresh_interval(p.github_id) END)
UNION ALL
SELECT 'tech',t.github_id,t.provider||':'||t.handle,t.attempted_at FROM tech_refresh t JOIN portfolios p ON p.github_id=t.github_id
WHERE t.enabled AND p.suspended_at IS NULL
AND (t.attempted_at IS NULL OR t.attempted_at<now()-buildit_refresh_interval(t.github_id))
UNION ALL
SELECT 'leetcode',l.github_id,'',l.attempted_at FROM leetcode_connections l JOIN portfolios p ON p.github_id=l.github_id
WHERE l.enabled AND l.expires_at>now() AND p.suspended_at IS NULL
AND (l.attempted_at IS NULL OR l.attempted_at<now()-interval '24 hours');
