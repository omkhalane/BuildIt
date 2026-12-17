-- Read-only aggregate diagnostics; run with psql against intended DB.
BEGIN READ ONLY;
SET LOCAL statement_timeout = '15s';
SELECT pg_database_size(current_database()) AS database_bytes;
SELECT relname, pg_total_relation_size(relid) AS total_bytes, n_live_tup,n_dead_tup FROM pg_stat_user_tables ORDER BY total_bytes DESC;
SELECT count(*) AS accounts, coalesce(sum(pg_column_size(draft)),0) AS draft_bytes, coalesce(sum(pg_column_size(published)),0) AS published_bytes, coalesce(avg(pg_column_size(draft)),0)::bigint AS avg_draft_bytes FROM portfolios;
SELECT count(*) AS versions, coalesce(sum(pg_column_size(snapshot)),0) AS snapshot_bytes FROM portfolio_versions;
SELECT count(*) FILTER (WHERE auto_sync AND suspended_at IS NULL) AS github_opt_in, count(*) FILTER (WHERE auto_sync AND suspended_at IS NULL AND (last_synced_at IS NULL OR last_synced_at<now()-interval '24 hours')) AS github_due FROM portfolios;
SELECT provider,status,count(*) AS accounts FROM provider_refresh GROUP BY provider,status ORDER BY provider,status;
SELECT count(*) AS unique_history_images, coalesce(sum(pg_column_size(data_url)),0) AS encoded_history_image_bytes FROM portfolio_history_media;
SELECT normalized AS compact_live_media FROM portfolio_storage_config WHERE singleton;
SELECT coalesce(sum(cardinality(draft_media_hashes)),0) AS draft_refs,coalesce(sum(cardinality(published_media_hashes)),0) AS published_refs FROM portfolios;
ROLLBACK;
