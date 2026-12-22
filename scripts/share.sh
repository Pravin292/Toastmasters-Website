#!/usr/bin/env bash
# Share the locally running app through a temporary public link (Cloudflare quick tunnel, no account needed).
# Needs scripts/dev.sh running (database + API) and `brew install cloudflared`. Stop with Ctrl-C.
# Anyone with the link can open the app and register as a member while it is up.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT="${SHARE_PORT:-5180}"
cleanup() { kill "${VITE_PID:-}" "${TUN_PID:-}" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
( cd "$ROOT/rathinam-frontend" && FRONTEND_PORT="$PORT" VITE_API_BASE_URL=/api/v1 exec node node_modules/vite/bin/vite.js --bypass-lock ) &
VITE_PID=$!
sleep 3
cloudflared tunnel --url "http://127.0.0.1:$PORT" &
TUN_PID=$!
wait "$TUN_PID"
