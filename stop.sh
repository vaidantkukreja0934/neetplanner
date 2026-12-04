#!/usr/bin/env bash
#
# NeetPlanner stopper — stops the instance started by ./start.sh.
#
# Usage: ./stop.sh
#
# Only the process recorded in the PID file is terminated. If the
# application was started some other way, this script says so and does
# nothing.

set -u

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_DIR="${DATA_DIR:-$APP_DIR/data}"
PID_FILE="$DATA_DIR/neet-planner.pid"

if [ ! -f "$PID_FILE" ]; then
  echo "NeetPlanner is not running (no PID file found at $PID_FILE)."
  exit 0
fi

PID="$(cat "$PID_FILE" 2>/dev/null || echo '')"

if [ -z "$PID" ]; then
  rm -f "$PID_FILE"
  echo "NeetPlanner is not running (empty PID file removed)."
  exit 0
fi

if ! kill -0 "$PID" 2>/dev/null; then
  echo "NeetPlanner is not running (stale PID $PID removed)."
  rm -f "$PID_FILE"
  exit 0
fi

# Safety: only stop a process that is actually NeetPlanner's server, so a
# recycled PID never kills an unrelated process.
if ! ps -p "$PID" -o command= 2>/dev/null | grep -q 'node index.js'; then
  echo "error: PID $PID is not NeetPlanner's server — refusing to stop it." >&2
  echo "Remove $PID_FILE manually only if you are sure it is stale." >&2
  exit 1
fi

echo "Stopping NeetPlanner (PID $PID) …"
kill "$PID" 2>/dev/null || true

for _ in $(seq 1 20); do
  if ! kill -0 "$PID" 2>/dev/null; then
    rm -f "$PID_FILE"
    echo "NeetPlanner stopped."
    exit 0
  fi
  sleep 0.5
done

echo "warning: PID $PID did not exit within 10 seconds; it is still running." >&2
echo "You can check it with: ps -p $PID" >&2
exit 1
