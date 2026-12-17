#!/usr/bin/env bash
# CI-only logical backup and restore drill. No real user data or credentials.
set -Eeuo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${TEST_DATABASE:-}" == 1 ]] || { echo "CI test database required"; exit 1; }
container="${1:?PostgreSQL test service container ID required}"
[[ "$container" =~ ^[a-f0-9]{12,64}$ ]] || exit 1
d=(docker exec -i "$container")
query(){ "${d[@]}" psql -X -qAt -v ON_ERROR_STOP=1 -U buildit -d "$1" -c "$2"; }
cleanup(){
 "${d[@]}" dropdb -U buildit --if-exists buildit_restore_test >/dev/null 2>&1 || true
 "${d[@]}" rm -f /tmp/buildit-ci-dump >/dev/null 2>&1 || true
 query buildit_test "DELETE FROM portfolios WHERE github_id='ci-backup-fixture'" >/dev/null 2>&1 || true
}
trap cleanup EXIT
query buildit_test "INSERT INTO portfolios(github_id,username,draft) VALUES('ci-backup-fixture','ci-backup-fixture','{\"name\":\"Backup fixture\"}'::jsonb)"
query buildit_test "INSERT INTO portfolio_history_media(github_id,hash,data_url) VALUES('ci-backup-fixture',repeat('a',64),'data:image/jpeg;base64,/9j/AAAA')"
query buildit_test "INSERT INTO portfolio_versions(github_id,snapshot,media_hashes) VALUES('ci-backup-fixture',jsonb_build_object('avatar','buildit-history-media:'||repeat('a',64)),ARRAY[repeat('a',64)])"
"${d[@]}" pg_dump -Fc --no-owner -U buildit -d buildit_test -f /tmp/buildit-ci-dump
"${d[@]}" createdb -U buildit buildit_restore_test
"${d[@]}" pg_restore --exit-on-error --no-owner -U buildit -d buildit_restore_test /tmp/buildit-ci-dump
digest="SELECT md5(string_agg(name||':'||checksum,',' ORDER BY name)) FROM buildit_migrations"
[[ "$(query buildit_test "$digest")" == "$(query buildit_restore_test "$digest")" ]]
[[ "$(query buildit_restore_test "SELECT buildit_history_hydrate(github_id,snapshot)->>'avatar' FROM portfolio_versions WHERE github_id='ci-backup-fixture'")" == 'data:image/jpeg;base64,/9j/AAAA' ]]
query buildit_restore_test "DELETE FROM portfolios WHERE github_id='ci-backup-fixture'"
[[ "$(query buildit_restore_test "SELECT count(*) FROM portfolio_history_media WHERE github_id='ci-backup-fixture'")" == 0 ]]
echo "Backup/restore drill passed: migration checksums, historical image round trip, account cascade."
