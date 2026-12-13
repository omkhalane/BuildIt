#!/usr/bin/env bash
set -Eeuo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
umask 077

for cmd in node npm docker; do
  command -v "$cmd" >/dev/null || { echo "Missing $cmd. Install Node.js 22 and Docker first." >&2; exit 1; }
done
node -e 'if (+process.versions.node.split(".")[0] < 22) { console.error("Node.js 22+ required"); process.exit(1) }'
DEMO=0
RESET=0
case "${1:-}" in
  --demo) DEMO=1;;
  --demo-reset) DEMO=1; RESET=1;;
  "") ;;
  *) echo 'Usage: ./run.sh [--demo|--demo-reset]' >&2; exit 1;;
esac
if [[ "$DEMO" == 0 ]]; then
node scripts/local-env.mjs init

if node scripts/local-env.mjs needs AUTH_GITHUB_ID || node scripts/local-env.mjs needs AUTH_GITHUB_SECRET; then
  echo "Create OAuth credentials at https://github.com/settings/applications/new"
  echo "Homepage: http://localhost:3000"
  echo "Redirect URI: http://localhost:3000/api/auth/callback/github"
  id="" secret=""
  if node scripts/local-env.mjs needs AUTH_GITHUB_ID; then read -rp "GitHub Client ID: " id </dev/tty; fi
  if node scripts/local-env.mjs needs AUTH_GITHUB_SECRET; then read -rsp "GitHub Client Secret: " secret </dev/tty; echo; fi
  BUILDIT_INPUT_ID="$id" BUILDIT_INPUT_SECRET="$secret" node scripts/local-env.mjs oauth
  unset id secret
fi
fi

DOCKER=(docker)
if ! docker info >/dev/null 2>&1; then
  command -v sudo >/dev/null || { echo "Start Docker and grant your user access." >&2; exit 1; }
  DOCKER=(sudo docker)
  if ! "${DOCKER[@]}" info >/dev/null; then
    command -v systemctl >/dev/null || { echo "Start Docker Desktop or the Docker daemon." >&2; exit 1; }
    sudo systemctl start docker
    "${DOCKER[@]}" info >/dev/null
  fi
fi

if "${DOCKER[@]}" container inspect buildit-postgres >/dev/null 2>&1; then
  # Reuse the container made by previous setup scripts; never replace it.
  "${DOCKER[@]}" start buildit-postgres >/dev/null
else
  "${DOCKER[@]}" volume create buildit_pgdata >/dev/null
  if "${DOCKER[@]}" compose version >/dev/null 2>&1; then
    "${DOCKER[@]}" compose -f compose.yaml up -d db
  else
    "${DOCKER[@]}" run -d --name buildit-postgres --restart unless-stopped \
      -e POSTGRES_USER=buildit -e POSTGRES_PASSWORD=buildit_local -e POSTGRES_DB=buildit \
      -p 127.0.0.1:5433:5432 -v buildit_pgdata:/var/lib/postgresql/data postgres:16
  fi
fi
if [[ "$("${DOCKER[@]}" port buildit-postgres 5432/tcp)" != "127.0.0.1:5433" ]]; then
  echo "Existing database container has unexpected port mapping. No migrations ran." >&2
  exit 1
fi
echo "Waiting for PostgreSQL..."
for ((i=0;i<60;i++)); do
  if "${DOCKER[@]}" exec buildit-postgres pg_isready -U buildit -d buildit >/dev/null 2>&1; then break; fi
  sleep 1
done
"${DOCKER[@]}" exec buildit-postgres pg_isready -U buildit -d buildit

# Install only when dependencies or Node version change, or the install is missing.
fingerprint="$(node -e 'const fs=require("fs"),c=require("crypto"); console.log(c.createHash("sha256").update(fs.readFileSync("package-lock.json")).update(process.version).digest("hex"))')"
if [[ ! -f node_modules/next/dist/bin/next || ! -f node_modules/.buildit-install || "$(cat node_modules/.buildit-install)" != "$fingerprint" ]]; then
  npm ci --no-audit --no-fund
  printf '%s\n' "$fingerprint" > node_modules/.buildit-install
fi

# Prevent inherited shell credentials from overriding local configuration.
unset DATABASE_URL AUTH_URL APP_URL AUTH_SECRET AUTH_GITHUB_ID AUTH_GITHUB_SECRET \
  GITHUB_PUBLIC_API_TOKEN OPENAI_API_KEY OPENAI_MODEL STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET \
  STRIPE_CAREER_PRICE_ID BUILDIT_ADMIN_GITHUB_IDS CRON_SECRET CUSTOM_DOMAINS_ENABLED WAKATIME_CLIENT_ID WAKATIME_CLIENT_SECRET WAKATIME_TOKEN_KEY
unset LOCAL_AUTO_REFRESH ATCODER_PROBLEMS_ENABLED CODING_LEETCODE_API_URL CODING_LEETCODE_API_TOKEN CODING_CODECHEF_API_URL CODING_CODECHEF_API_TOKEN CODING_ATCODER_API_URL CODING_ATCODER_API_TOKEN CODING_HACKERRANK_API_URL CODING_HACKERRANK_API_TOKEN CODING_GFG_API_URL CODING_GFG_API_TOKEN CODING_CODE360_API_URL CODING_CODE360_API_TOKEN
unset STACKEXCHANGE_API_KEY LINKEDIN_CLIENT_ID LINKEDIN_CLIENT_SECRET
unset LEETCODE_PROFILE_ENDPOINT LEETCODE_PROFILE_TOKEN LEETCODE_PROFILE_SOURCE LEETCODE_SELECTOR_PERMISSION LEETCODE_SELECTOR_CONFIG
unset BUILDIT_DEMO_MODE BUILDIT_DEMO_KEY BUILDIT_DEMO_RESET
if [[ "$DEMO" == 1 ]]; then
  # A separate database on the local container; never write demo rows to buildit.
  if [[ "$("${DOCKER[@]}" exec buildit-postgres psql -U buildit -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='buildit_demo'")" != "1" ]]; then
    "${DOCKER[@]}" exec buildit-postgres createdb -U buildit buildit_demo
  fi
  export DATABASE_URL="postgresql://buildit:buildit_local@localhost:5433/buildit_demo"
  export APP_URL="http://localhost:3000" AUTH_URL="http://localhost:3000"
  export BUILDIT_DEMO_MODE=1 BUILDIT_DEMO_RESET="$RESET"
  export BUILDIT_DEMO_KEY="$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
  export AUTH_SECRET="$(node -e 'console.log(require("crypto").randomBytes(32).toString("base64"))')"
  # Explicitly mask any real credentials in .env.local; do not load it for the seed.
  export AUTH_GITHUB_ID="" AUTH_GITHUB_SECRET="" GITHUB_PUBLIC_API_TOKEN="" OPENAI_API_KEY="" OPENAI_MODEL=""
  export STRIPE_SECRET_KEY="" STRIPE_WEBHOOK_SECRET="" STRIPE_CAREER_PRICE_ID="" WAKATIME_CLIENT_ID="" WAKATIME_CLIENT_SECRET="" WAKATIME_TOKEN_KEY=""
  export STACKEXCHANGE_API_KEY="" LINKEDIN_CLIENT_ID="" LINKEDIN_CLIENT_SECRET=""
  export LEETCODE_PROFILE_ENDPOINT="" LEETCODE_PROFILE_TOKEN="" LEETCODE_SELECTOR_PERMISSION=false LEETCODE_SELECTOR_CONFIG=""
  export CRON_SECRET="" CUSTOM_DOMAINS_ENABLED=false BUILDIT_ADMIN_GITHUB_IDS=""
  node scripts/migrate.mjs
  node scripts/seed-demo.mjs
  echo "DEMO portfolio: http://localhost:3000/omkhalane"
  echo "DEMO sign-in:   http://localhost:3000/login"
  export NODE_ENV=development
  exec node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3000
fi
node --env-file=.env.local scripts/migrate.mjs
echo "Buildit: http://localhost:3000 (Ctrl+C stops the web server; the database remains running)"
exec node --env-file=.env.local scripts/local-server.mjs
