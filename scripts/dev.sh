#!/usr/bin/env bash
# One command to run the whole platform locally:  scripts/dev.sh        (stop with Ctrl-C, or: scripts/dev.sh stop)
#   - an isolated PostgreSQL on 127.0.0.1:5433 (see scripts/dev-db.sh)
#   - the Spring Boot API on the first free port from 8080
#   - the React app on the first free port from 5173
# Credentials and secrets are generated into .local/dev.env (never committed).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL="$ROOT/.local"; LOGS="$LOCAL/logs"; PIDS="$LOCAL/run.pids"
mkdir -p "$LOGS"

kill_tree() { # a process and everything it started
  local pid="$1" child
  for child in $(pgrep -P "$pid" 2>/dev/null || true); do kill_tree "$child"; done
  kill "$pid" 2>/dev/null || true
}

stop_all() {
  if [ -f "$PIDS" ]; then
    while read -r pid; do kill_tree "$pid"; done < "$PIDS"
    rm -f "$PIDS"
  fi
  "$ROOT/scripts/dev-db.sh" stop >/dev/null 2>&1 || true
}
if [ "${1:-}" = "stop" ]; then stop_all; echo "Stopped."; exit 0; fi

free_port() { local p="$1"; while lsof -nP -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1; do p=$((p + 1)); done; echo "$p"; }

stop_all
trap 'echo; echo "Stopping..."; stop_all; exit 0' INT TERM

"$ROOT/scripts/dev-db.sh" start
set -a; . "$LOCAL/dev.env"; set +a

BACKEND_PORT="$(free_port 8080)"; FRONTEND_PORT="$(free_port 5173)"
export APP_STORAGE_DIR="${APP_STORAGE_DIR:-$LOCAL/uploads}"   # uploaded photographs; back this folder up with the database
export PORT="$BACKEND_PORT" FRONTEND_PORT
export CORS_ALLOWED_ORIGINS="http://localhost:$FRONTEND_PORT,http://127.0.0.1:$FRONTEND_PORT"
export VITE_API_BASE_URL="http://127.0.0.1:$BACKEND_PORT/api/v1"
export BASE_URL="http://127.0.0.1:$BACKEND_PORT"

echo "Building the backend..."
( cd "$ROOT/rathinam-backend" && mvn -q -B -DskipTests package )
JAR="$(ls "$ROOT"/rathinam-backend/target/rathinam-backend-*.jar | head -1)"
nohup java -jar "$JAR" > "$LOGS/backend.log" 2>&1 & echo $! >> "$PIDS"

echo "Waiting for the API on port $BACKEND_PORT..."
for _ in $(seq 1 60); do
  curl -fs "$BASE_URL/api/v1/health" >/dev/null 2>&1 && break
  sleep 1
done
curl -fs "$BASE_URL/api/v1/health" >/dev/null || { echo "The backend did not start. See $LOGS/backend.log"; stop_all; exit 1; }

python3 "$ROOT/scripts/seed-demo.py" || true

[ -d "$ROOT/rathinam-frontend/node_modules" ] || ( cd "$ROOT/rathinam-frontend" && npm ci )
( cd "$ROOT/rathinam-frontend" && nohup node node_modules/vite/bin/vite.js > "$LOGS/frontend.log" 2>&1 & echo $! >> "$PIDS" )
for _ in $(seq 1 30); do curl -fs "http://127.0.0.1:$FRONTEND_PORT" >/dev/null 2>&1 && break; sleep 1; done

cat <<EOF

  ┌─────────────────────────────────────────────────────────────┐
  │  Rathinam Toastmasters Platform is running                  │
  ├─────────────────────────────────────────────────────────────┤
  │  App        http://localhost:$FRONTEND_PORT
  │  API        http://127.0.0.1:$BACKEND_PORT/api/v1
  │  Sign in    $APP_BOOTSTRAP_ADMIN_EMAIL
  │  Password   $APP_BOOTSTRAP_ADMIN_PASSWORD
  │  New members can register themselves (no invite code)
  │  Logs       .local/logs/      Stop: Ctrl-C or scripts/dev.sh stop
  └─────────────────────────────────────────────────────────────┘

EOF
wait
