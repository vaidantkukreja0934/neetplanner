#!/usr/bin/env bash
#
# NeetPlanner launcher — starts the backend server.
#
# Usage: ./start.sh
#
# Honors the same environment variables as the backend (PORT, HOST,
# DATA_DIR, UPLOAD_DIR, COOKIE_SECURE). When they are unset, the default
# values used by the backend apply (data/ and uploads/ inside this folder).
#
# The instance is tracked with a PID file so ./stop.sh can stop exactly
# this application and nothing else.

set -u

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$APP_DIR/backend"

PORT="${PORT:-3001}"
HOST="${HOST:-0.0.0.0}"
DATA_DIR="${DATA_DIR:-$APP_DIR/data}"
UPLOAD_DIR="${UPLOAD_DIR:-$APP_DIR/uploads}"

mkdir -p "$DATA_DIR" "$UPLOAD_DIR" || { echo "error: cannot create data directories" >&2; exit 1; }

PID_FILE="$DATA_DIR/neet-planner.pid"
LOG_FILE="$DATA_DIR/neet-planner.log"

url="http://127.0.0.1:${PORT}/api/health"

# Already running?
if [ -f "$PID_FILE" ]; then
  PID="$(cat "$PID_FILE" 2>/dev/null || echo '')"
  if [ -n "$PID" ] && kill -0 "$PID" 2>/dev/null; then
    echo "NeetPlanner is already running (PID $PID) at http://localhost:${PORT}"
    exit 0
  fi
  # Stale PID file (process gone). Clean it up.
  rm -f "$PID_FILE"
fi

cd "$BACKEND_DIR" || { echo "error: backend directory not found: $BACKEND_DIR" >&2; exit 1; }

if [ ! -f index.js ]; then
  echo "error: $BACKEND_DIR/index.js not found — is this the right directory?" >&2
  exit 1
fi

nohup env PORT="$PORT" HOST="$HOST" DATA_DIR="$DATA_DIR" UPLOAD_DIR="$UPLOAD_DIR" \
  node index.js >>"$LOG_FILE" 2>&1 &
PID=$!
echo "$PID" > "$PID_FILE"

# Wait for the server to become healthy.
for _ in $(seq 1 30); do
  if curl -fsS "$url" >/dev/null 2>&1; then
    echo "NeetPlanner started (PID $PID) at http://localhost:${PORT}"
    echo "Logs: $LOG_FILE"
    exit 0
  fi
  sleep 0.5
done

echo "error: NeetPlanner did not become ready in time." >&2
echo "Last log lines:" >&2
tail -n 15 "$LOG_FILE" >&2 2>/dev/null
kill "$PID" 2>/dev/null || true
rm -f "$PID_FILE"
exit 1
