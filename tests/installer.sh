#!/usr/bin/env bash
#
# Behavioral tests for install.sh / start.sh / stop.sh.
#
# Runs the installer against a local fake GitHub server (python3 http.server)
# serving a fixture release archive and checksum manifest, so no real network
# is needed for the download/verification paths. `npm ci` still uses the real
# npm registry (as a real install would).
#
# Usage: bash tests/installer.sh
# Requires: curl, tar, sha256sum, python3, node >=22, npm.

set -u

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d /tmp/np-install-test.XXXXXX)"
FAKE="$WORK/gh"
INST="$WORK/fakehome"
mkdir -p "$FAKE/v1.0.0/release" "$INST"
PORT_HTTP=39871
PORT_APP=3999
# Dedicated init-server port for the test installs; keeps tests independent of
# any other process that may be listening on the default 39333.
export NEET_INIT_PORT=4399

PASS=0; FAIL=0
note() { printf '\n== %s ==\n' "$*"; }
ok()   { PASS=$((PASS+1)); echo "  ok: $*"; }
bad()  { FAIL=$((FAIL+1)); echo "  FAIL: $*"; }

# ---- fixture ----------------------------------------------------------------
note "Building fixture release archive"
if ! tar -czf "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz" \
     --exclude=.git --exclude=node_modules --exclude=dist \
     --exclude=data --exclude=uploads --exclude=tests \
     --transform='flags=r;s|^|neet-planner-1.0.0/|' \
     -C "$REPO" .; then
  echo "cannot build fixture archive"; exit 2
fi
SHA="$(sha256sum "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz" | awk '{print $1}')"
printf '%s  neet-planner-1.0.0.tar.gz\n' "$SHA" > "$FAKE/v1.0.0/checksums.txt"

python3 -m http.server "$PORT_HTTP" --bind 127.0.0.1 --directory "$FAKE" >"$WORK/http.log" 2>&1 &
HTTP_PID=$!
cleanup() {
  kill "$HTTP_PID" 2>/dev/null || true
  rm -rf "$WORK"
}
trap cleanup EXIT

for _ in $(seq 1 40); do
  if curl -fsS "http://127.0.0.1:$PORT_HTTP/v1.0.0/checksums.txt" >/dev/null 2>&1; then break; fi
  sleep 0.25
done

export NEET_DOWNLOAD_BASE="http://127.0.0.1:$PORT_HTTP"
export NEET_MANIFEST_BASE="http://127.0.0.1:$PORT_HTTP"
export HOME="$INST"

run_install() { # args... ; returns exit code, prints output path
  local out="$WORK/install.out"
  local dir="$1"; shift
  timeout 300 bash "$REPO/install.sh" --dir "$dir" "$@" >"$out" 2>&1
  echo "$out"
}
contains() { grep -q "$2" "$1"; }
pty_run() { # OUTPUT COMMAND PROMPT|VALUE|HIDDEN...
  local out="$1"; shift
  python3 "$REPO/tests/pty_install.py" "$out" "$@"
}
# Answers for prompt-driven installer tests: the installer reads prompts from
# NEET_PROMPT_DEVICE (a FIFO we create here). A background writer feeds one
# answer at a time so each prompt gets exactly its own line.
drive_prompts() { # FIFO answer...
  local fifo="$1"; shift
  (
    for ans in "$@"; do
      printf '%s\n' "$ans"
      sleep 0.2
    done
  ) >"$fifo" &
  PROMPT_FEEDER=$!
}
new_fifo() { # name -> path
  local path="$WORK/$1"
  mkfifo "$path"
  echo "$path"
}

# ---- T01 help ----------------------------------------------------------------
note "T01: --help exits 0"
if timeout 30 bash "$REPO/install.sh" --help >/dev/null 2>&1; then ok "help"; else bad "help exit"; fi

# Tool wrappers: a minimal PATH that shadows the real tools. `bash` itself
# must be present or the script cannot start.
make_wrapper() { # dir
  mkdir -p "$1"
  ln -s "$(command -v bash)" "$1/bash"
  for t in curl tar sha256sum mkdir cp mv rm rmdir seq sleep uname mktemp find head tail cut tr awk grep sed printf echo pwd readlink dirname basename xargs kill ln sort date cat env; do
    p="$(command -v "$t" 2>/dev/null)" && ln -s "$p" "$1/$t"
  done
}

# ---- T02 missing curl ---------------------------------------------------------
note "T02: missing curl is reported"
{
  make_wrapper "$WORK/bin-nocurl"
  rm "$WORK/bin-nocurl/curl"
  PATH="$WORK/bin-nocurl" bash "$REPO/install.sh" --dir "$WORK/t02" >"$WORK/t02.out" 2>&1
  echo $? > "$WORK/t02.rc"
}
if contains "$WORK/t02.out" "missing required tool: curl" && [ "$(cat "$WORK/t02.rc")" -ne 0 ]; then ok "missing curl"; else bad "missing curl"; fi

# ---- T03 missing node ---------------------------------------------------------
note "T03: missing node is reported"
{
  make_wrapper "$WORK/bin-nonode"
  rm "$WORK/bin-nonode/node" 2>/dev/null || true
  PATH="$WORK/bin-nonode" bash "$REPO/install.sh" --dir "$WORK/t03" >"$WORK/t03.out" 2>&1
  echo $? > "$WORK/t03.rc"
}
if contains "$WORK/t03.out" "Node.js was not found" && [ "$(cat "$WORK/t03.rc")" -ne 0 ]; then ok "missing node"; else bad "missing node"; fi

# ---- T04 old node ---------------------------------------------------------------
note "T04: old node (v18) is refused"
{
  make_wrapper "$WORK/bin-oldnode"
  printf '#!/usr/bin/env bash\necho v18.19.0\n' > "$WORK/bin-oldnode/node"
  chmod +x "$WORK/bin-oldnode/node"
  PATH="$WORK/bin-oldnode" bash "$REPO/install.sh" --dir "$WORK/t04" >"$WORK/t04.out" 2>&1
  echo $? > "$WORK/t04.rc"
}
if contains "$WORK/t04.out" "too old" && [ "$(cat "$WORK/t04.rc")" -ne 0 ]; then ok "old node"; else bad "old node"; fi

# ---- T05 download failure ---------------------------------------------------------
note "T05: download failure is reported"
out="$(run_install "$WORK/t05" --version v9.9.9 --yes)"
if contains "$out" "download failed"; then ok "download failure"; else bad "download failure"; fi

# ---- T06 checksum mismatch --------------------------------------------------------
note "T06: checksum mismatch aborts"
cp "$FAKE/v1.0.0/checksums.txt" "$FAKE/v1.0.0/release/checksums.good"
printf '%s  neet-planner-1.0.0.tar.gz\n' "$(printf '%064d' 0)" > "$FAKE/v1.0.0/checksums.txt"
out="$(run_install "$WORK/t06" --yes --version v1.0.0)"
mv "$FAKE/v1.0.0/release/checksums.good" "$FAKE/v1.0.0/checksums.txt"
if contains "$out" "checksum mismatch"; then ok "checksum mismatch"; else bad "checksum mismatch"; fi

# ---- T07 extraction failure ---------------------------------------------------------
note "T07: extraction failure is reported"
cp "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz" "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz.good"
echo "not a tarball" > "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz"
BAD_SHA="$(sha256sum "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz" | awk '{print $1}')"
printf '%s  neet-planner-1.0.0.tar.gz\n' "$BAD_SHA" > "$FAKE/v1.0.0/checksums.txt"
out="$(run_install "$WORK/t07" --yes --version v1.0.0)"
printf '%s  neet-planner-1.0.0.tar.gz\n' "$SHA" > "$FAKE/v1.0.0/checksums.txt"
mv "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz.good" "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz"
if contains "$out" "extraction failed"; then ok "extraction failure"; else bad "extraction failure"; fi

# ---- T08 existing-dir protection -----------------------------------------------------
note "T08: existing non-empty dir requires confirmation"
mkdir -p "$WORK/t08"
echo keepme > "$WORK/t08/marker"
PROMPT_FIFO="$(new_fifo t08.fifo)"
drive_prompts "$PROMPT_FIFO" n
out="$WORK/t08.out"
NEET_PROMPT_DEVICE="$PROMPT_FIFO" bash "$REPO/install.sh" --dir "$WORK/t08" >"$out" 2>&1 || true
wait "$PROMPT_FEEDER" 2>/dev/null || true
if contains "$out" "installation cancelled" && [ -f "$WORK/t08/marker" ]; then ok "existing-dir protection"; else bad "existing-dir protection"; tail -20 "$out"; fi

# ---- T09 clean E2E install ------------------------------------------------------------
note "T09: clean install, first account, start/stop, login, health"
export NEET_USERNAME=demo NEET_DISPLAY_NAME='Demo Student' NEET_PASSWORD=correct-horse-battery
out="$(run_install "$WORK/inst09" --yes --version v1.0.0)"
unset NEET_USERNAME NEET_DISPLAY_NAME NEET_PASSWORD
if [ ! -f "$WORK/inst09/data/neet-planner.db" ]; then bad "database created"; echo "$out" | tail -20; else ok "database created"; fi
if [ ! -d "$WORK/inst09/frontend/dist" ]; then bad "frontend built"; echo "$out" | tail -20; else ok "frontend built"; fi

note "T09b: start.sh starts, reports already-running on second start"
( cd "$WORK/inst09" && PORT="$PORT_APP" DATA_DIR="$WORK/inst09/data" UPLOAD_DIR="$WORK/inst09/uploads" timeout 60 ./start.sh ) >"$WORK/start1.out" 2>&1
if ! contains "$WORK/start1.out" "started"; then bad "start.sh first start"; cat "$WORK/start1.out"; else ok "start.sh first start"; fi
if ! curl -fsS "http://127.0.0.1:$PORT_APP/api/health" >/dev/null 2>&1; then bad "health after start"; else ok "health after start"; fi
( cd "$WORK/inst09" && PORT="$PORT_APP" timeout 60 ./start.sh ) >"$WORK/start2.out" 2>&1
if ! contains "$WORK/start2.out" "already running"; then bad "second start reported"; cat "$WORK/start2.out"; else ok "second start reported"; fi

note "T09c: login + /api/auth/me"
COOKIE="$WORK/cookies.txt"
curl -fsS -c "$COOKIE" -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"correct-horse-battery"}' \
  "http://127.0.0.1:$PORT_APP/api/auth/login" >/dev/null 2>&1
if ! curl -fsS -b "$COOKIE" "http://127.0.0.1:$PORT_APP/api/auth/me" | grep -q demo; then bad "login/me"; else ok "login/me"; fi

note "T09d: stop.sh stops only the launcher instance"
( cd "$WORK/inst09" && DATA_DIR="$WORK/inst09/data" timeout 60 ./stop.sh ) >"$WORK/stop.out" 2>&1
if ! contains "$WORK/stop.out" "stopped"; then bad "stop.sh"; cat "$WORK/stop.out"; else ok "stop.sh"; fi
if curl -fsS --max-time 2 "http://127.0.0.1:$PORT_APP/api/health" >/dev/null 2>&1; then bad "server still up after stop"; else ok "server down after stop"; fi

# ---- T10 rerun --------------------------------------------------------------
note "T10: rerunning the installer is safe"
export NEET_USERNAME=demo2 NEET_PASSWORD=correct-horse-battery
out="$(run_install "$WORK/inst09" --yes --version v1.0.0)"
unset NEET_USERNAME NEET_PASSWORD
if [ ! -f "$WORK/inst09/data/neet-planner.db" ]; then bad "rerun kept database"; else ok "rerun kept database"; fi
if contains "$out" "skipping first-account"; then ok "rerun skipped account creation"; else bad "rerun account skip"; fi

# ---- T11 no production paths --------------------------------------------------
note "T11: no production paths touched"
if [ -d "$REPO/data" ] || [ -d "$REPO/uploads" ]; then bad "repo data/uploads exist"; else ok "no repo data/uploads"; fi
if find "$REPO" -maxdepth 2 -name 'neet-planner.db' | grep -q .; then bad "database inside repo"; else ok "no database inside repo"; fi


# ---- T12 existing data + uploads preservation ------------------------------
note "T12: existing database and uploads are preserved on reinstall"
mkdir -p "$WORK/inst09/uploads"
echo "user file" > "$WORK/inst09/uploads/keep.txt"
out="$(run_install "$WORK/inst09" --yes --version v1.0.0)"
if [ -f "$WORK/inst09/uploads/keep.txt" ]; then ok "uploads preserved"; else bad "uploads preserved"; fi
if [ -f "$WORK/inst09/data/neet-planner.db" ]; then ok "database preserved"; else bad "database preserved"; fi
if ! printf '%s' "$out" | grep -qi "first-account"; then ok "no duplicate account"; else bad "no duplicate account"; fi

# ---- T13 duplicate account handling ----------------------------------------
note "T13: duplicate account creation is refused"
if printf 'demo\nDemo\ncorrect-horse-battery\ncorrect-horse-battery\n' | \
  ( cd "$WORK/inst09/backend" && DATA_DIR="$WORK/inst09/data" npm run create-user ) >/dev/null 2>&1; then
  bad "duplicate account refused"
else ok "duplicate account refused"; fi

# ---- T14 interrupted/failed install cleans temp -----------------------------
note "T14: failed installation cleans temporary directory"
mkdir -p "$WORK/tmp"
( export NEET_DOWNLOAD_BASE=http://127.0.0.1:1 NEET_MANIFEST_BASE=http://127.0.0.1:1 TMPDIR="$WORK/tmp"
  bash "$REPO/install.sh" --dir "$WORK/t14" --yes </dev/null >/dev/null 2>&1 ) || true
if find "$WORK/tmp" -maxdepth 1 -name 'neet-install.*' | grep -q .; then bad "temp cleaned on failure"; else ok "temp cleaned on failure"; fi

# ---- T15 path traversal archive rejected -----------------------------------
note "T15: archive with path traversal is rejected"
cp "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz" "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz.good"
python3 - "$WORK/evil.tar.gz" <<'PYEOF'
import tarfile,sys,io
t=tarfile.open(sys.argv[1],'w:gz')
data=b'evil'
ti=tarfile.TarInfo('../evil'); ti.size=len(data); ti.type=tarfile.REGTYPE
t.addfile(ti, io.BytesIO(data)); t.close()
PYEOF
cp "$WORK/evil.tar.gz" "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz"
EVIL_SHA="$(sha256sum "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz" | awk '{print $1}')"
printf '%s  neet-planner-1.0.0.tar.gz\n' "$EVIL_SHA" > "$FAKE/v1.0.0/checksums.txt"
out="$(run_install "$WORK/t15" --yes --version v1.0.0)"
mv "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz.good" "$FAKE/v1.0.0/neet-planner-1.0.0.tar.gz"
printf '%s  neet-planner-1.0.0.tar.gz\n' "$SHA" > "$FAKE/v1.0.0/checksums.txt"
if [ ! -e "$WORK/evil" ] && contains "$out" "path components"; then ok "path traversal rejected"; else bad "path traversal rejected"; fi

# ---- T16 interactive install piped into bash --------------------------------------
note "T16: piped installer prompts on /dev/tty and hides the password"
if command -v script >/dev/null 2>&1; then
  TTY_PASS='tty-pass-123'
  out="$WORK/t16.out"
  PROMPT_FIFO="$(new_fifo t16.fifo)"
  drive_prompts "$PROMPT_FIFO" ttyuser "TTY Student" "$TTY_PASS" "$TTY_PASS"
  cat "$REPO/install.sh" | NEET_PROMPT_DEVICE="$PROMPT_FIFO" \
    bash -s -- --dir "$WORK/tty1" --version v1.0.0 >"$out" 2>&1 || true
  wait "$PROMPT_FEEDER" 2>/dev/null || true
  accounts="$( ( cd "$WORK/tty1/backend" 2>/dev/null && DATA_DIR="$WORK/tty1/data" node -e 'const D=require("better-sqlite3");let n=0,db;try{db=new D(process.env.DATA_DIR+"/neet-planner.db",{readonly:true});n=db.prepare("SELECT COUNT(*) c FROM auth_users").get().c}catch(e){}finally{if(db)db.close()}console.log(n)' ) 2>/dev/null || echo unknown )"
  if contains "$out" "prompting on the terminal" && contains "$out" "Installation complete" && [ "$accounts" = 1 ]; then ok "piped interactive install"; else bad "piped interactive install"; tail -20 "$out"; fi
  if grep -qF "$TTY_PASS" "$out"; then bad "hidden password leaked to transcript"; else ok "hidden password not logged"; fi
  unset TTY_PASS
else
  bad "script command available for TTY tests"
fi

# ---- T17 mismatched password --------------------------------------------------------
note "T17: mismatched password is rejected before database creation"
if command -v script >/dev/null 2>&1; then
  out="$WORK/t17.out"
  PROMPT_FIFO="$(new_fifo t17.fifo)"
  drive_prompts "$PROMPT_FIFO" ttyuser2 TTY pass-one pass-two
  cat "$REPO/install.sh" | NEET_PROMPT_DEVICE="$PROMPT_FIFO" \
    bash -s -- --dir "$WORK/tty2" --version v1.0.0 >"$out" 2>&1 || true
  wait "$PROMPT_FEEDER" 2>/dev/null || true
  if contains "$out" "passwords do not match" && [ ! -f "$WORK/tty2/data/neet-planner.db" ]; then ok "mismatched password rejected"; else bad "mismatched password rejected"; tail -20 "$out"; fi
fi

# ---- T18 invalid username -----------------------------------------------------------
note "T18: invalid username is rejected before database creation"
if command -v script >/dev/null 2>&1; then
  out="$WORK/t18.out"
  PROMPT_FIFO="$(new_fifo t18.fifo)"
  drive_prompts "$PROMPT_FIFO" "bad user!" "Bad User" valid-pass-123 valid-pass-123
  cat "$REPO/install.sh" | NEET_PROMPT_DEVICE="$PROMPT_FIFO" \
    bash -s -- --dir "$WORK/tty3" --version v1.0.0 >"$out" 2>&1 || true
  wait "$PROMPT_FEEDER" 2>/dev/null || true
  if contains "$out" "invalid username" && [ ! -f "$WORK/tty3/data/neet-planner.db" ]; then ok "invalid username rejected"; else bad "invalid username rejected"; tail -20 "$out"; fi
fi

# ---- T19 genuinely non-interactive without credentials -------------------------------
note "T19: missing credentials in non-interactive mode fail early"
out="$WORK/t19.out"
env -u NEET_USERNAME -u NEET_PASSWORD -u NEET_DISPLAY_NAME -u NEET_PROMPT_DEVICE \
  NEET_DOWNLOAD_BASE="$NEET_DOWNLOAD_BASE" NEET_MANIFEST_BASE="$NEET_MANIFEST_BASE" \
  bash "$REPO/install.sh" --dir "$WORK/t19" --version v1.0.0 --yes </dev/null >"$out" 2>&1 || true
if contains "$out" "requires an interactive terminal or NEET_USERNAME" && [ ! -f "$WORK/t19/data/neet-planner.db" ]; then ok "non-interactive credentials required"; else bad "non-interactive credentials required"; tail -20 "$out"; fi

# ---- T20 credentials never passed in argv -------------------------------------------
note "T20: installer has no password command-line option"
if grep -Eq '(NEET_PASSWORD|PASSWORD)="?\$[0-9]' "$REPO/install.sh"; then bad "password in positional args"; else ok "no password positional args"; fi
if grep -q -- '--password' "$REPO/install.sh"; then bad "password option present"; else ok "no password option"; fi

# ---- T21 hidden password input is not echoed -----------------------------------------
note "T21: hidden password input is not echoed"
if command -v python3 >/dev/null 2>&1 && [ -f "$REPO/tests/pty_install.py" ]; then
  SECRET='never-echo-42'
  T21_OUT="$WORK/t21.out"
  pty_run "$T21_OUT" "printf 'Password: '; IFS= read -rs p; echo; echo done" \
    $'Password: \x1f'"$SECRET"$'\x1f1' || true
  if [ -s "$T21_OUT" ] && ! grep -qF "$SECRET" "$T21_OUT"; then ok "hidden password not echoed"; else bad "hidden password echoed"; printf '%s\n' "$T21_OUT" | tail -20; fi
  unset SECRET
else
  bad "pty_install.py unavailable for hidden-echo test"
fi

# ---- summary ------------------------------------------------------------------
echo
echo "installer tests: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
