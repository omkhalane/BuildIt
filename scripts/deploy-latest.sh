#!/usr/bin/env bash
# Release only the current reviewed main branch, using existing infrastructure.
set -Eeuo pipefail
umask 077
REPO="omkhalane/BuildIt"
ORIGIN="https://getbuildit.pages.dev"
ROOT="$HOME/.config/getbuildit"
ENV_FILE="$(realpath "${1:-$ROOT/production.env}")"
for cmd in git gh node npm pg_dump pg_restore flock timeout; do
  command -v "$cmd" >/dev/null || { echo "Missing required command: $cmd" >&2; exit 1; }
done
node -e 'if (+process.versions.node.split(".")[0] < 22) throw Error("Node 22+ required")'
test -f "$ENV_FILE" || { echo "Missing saved production.env" >&2; exit 1; }
mkdir -p "$ROOT/backups"
chmod 700 "$ROOT/backups"
exec 9>"$ROOT/deploy.lock"
flock -n 9 || { echo "Another BuildIt release is running" >&2; exit 1; }
gh auth status
SHA="$(gh api "repos/$REPO/commits/main" --jq .sha)"
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { echo "Cannot resolve current main" >&2; exit 1; }
echo "Checking exact release $SHA"
# Give new workflow runs time to register. Never accept a different commit or PR-only check.
for ((i=0;i<60;i++)); do
  RUNS="$(gh run list --repo "$REPO" --commit "$SHA" --event push --limit 100 --json databaseId,name,status,conclusion,headSha)"
  if IDS="$(SHA="$SHA" RUNS="$RUNS" node - <<'NODE'
const rows=JSON.parse(process.env.RUNS);
const names=["CI","Cloudflare compatibility","Independent static security checks"];
const current=names.map(name=>rows.find(r=>r.name===name&&r.headSha===process.env.SHA));
if(current.some(r=>!r))process.exit(1);
for(const r of current)console.log(r.databaseId);
NODE
)"; then break; fi
  if ((i==59)); then echo "Required push workflows were not registered; no deployment" >&2; exit 1; fi
  sleep 10
done
while read -r id; do
  [[ "$id" =~ ^[0-9]+$ ]] || exit 1
  timeout 35m gh run watch "$id" --repo "$REPO" --exit-status
  [[ "$(gh run view "$id" --repo "$REPO" --json conclusion --jq .conclusion)" == success ]] || { echo "Required check failed" >&2; exit 1; }
done <<< "$IDS"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
CHECKOUT="$HOME/BuildIt-release-$STAMP-${SHA:0:10}"
BACKUP="$ROOT/backups/buildit-$STAMP-${SHA:0:10}.dump"
git clone --branch main --single-branch "https://github.com/$REPO.git" "$CHECKOUT"
cd "$CHECKOUT"
git checkout --detach "$SHA"
[[ "$(git rev-parse HEAD)" == "$SHA" ]]
[[ -z "$(git status --porcelain)" ]]
# Parse dotenv as data, not shell. Connection passwords remain in a child-process
# environment, never command arguments, logs or source control.
node --input-type=module - "$ENV_FILE" "$BACKUP" "$ORIGIN" <<'NODE'
import {parseEnv} from "node:util";
import {readFileSync,statSync,chmodSync,renameSync,rmSync} from "node:fs";
import {spawnSync} from "node:child_process";
const [file,backup,origin]=process.argv.slice(2);
if((statSync(file).mode&0o077)!==0)throw Error("Set production.env to mode 600 first");
const config=parseEnv(readFileSync(file,"utf8"));
if(config.APP_URL?.replace(/\/$/,"")!==origin||config.AUTH_URL?.replace(/\/$/,"")!==origin)throw Error("Expected canonical production origin");
let url;
try{url=new URL(config.DATABASE_URL)}catch{throw Error("Invalid production DATABASE_URL")}
if(!["postgres:","postgresql:"].includes(url.protocol)||!url.hostname||!url.username||!url.password||!url.pathname||["localhost","127.0.0.1","[::1]","0.0.0.0"].includes(url.hostname)||/buildit_(test|demo)$/.test(url.pathname))throw Error("Refusing non-production database target");
const sslmode=url.searchParams.get("sslmode")??"require";
if(!["require","verify-ca","verify-full"].includes(sslmode))throw Error("Remote database TLS must be required");
const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith("PG")));
Object.assign(env,{PGHOST:url.hostname,PGPORT:url.port||"5432",PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGDATABASE:decodeURIComponent(url.pathname.slice(1)),PGSSLMODE:sslmode,PGCONNECT_TIMEOUT:"20"});
if(url.searchParams.has("channel_binding"))env.PGCHANNELBINDING=url.searchParams.get("channel_binding");
if(url.searchParams.has("sslrootcert"))env.PGSSLROOTCERT=url.searchParams.get("sslrootcert");
const tmp=backup+".partial";
try{
  const dump=spawnSync("pg_dump",["--format=custom","--file",tmp],{env,stdio:["ignore","inherit","inherit"]});
  if(dump.status!==0||dump.error)throw Error("Database backup failed; no deployment");
  chmodSync(tmp,0o600);
  const catalog=spawnSync("pg_restore",["--list",tmp],{stdio:["ignore","ignore","inherit"]});
  if(catalog.status!==0||catalog.error||statSync(tmp).size===0)throw Error("Backup catalog verification failed");
  renameSync(tmp,backup);
  console.log("Private database backup created and archive catalog verified.");
}finally{rmSync(tmp,{force:true})}
NODE
[[ "$(gh api "repos/$REPO/commits/main" --jq .sha)" == "$SHA" ]] || { echo "main advanced during backup. Run again for the new commit." >&2; exit 1; }
echo "Deploying tested release $SHA"
bash deploy.sh --production "$ENV_FILE"
echo "Release verified at $ORIGIN"
echo "Backup retained at $BACKUP"
echo "Complete live OAuth and Google/Bing verification using docs/RELEASE.md and docs/SEO.md."
