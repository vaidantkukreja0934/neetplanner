#!/usr/bin/env bash
#
# NeetPlanner installer — official one-command installer for Linux and macOS.
#
# Downloads a release archive from the official GitHub repository, verifies
# its SHA-256 checksum, extracts it, installs dependencies, builds the
# frontend, and helps create the first account.
#
# Usage:
#   bash install.sh                     # install latest (v1.0.4) to ~/neet-planner-release
#   bash install.sh --dir /opt/neet    # custom directory
#   bash install.sh --version v1.0.4   # specific release version
#   bash install.sh --yes               # do not prompt (use with care)
#
# Advanced/testing overrides (documented, not needed for normal use):
#   NEET_DOWNLOAD_BASE  base URL for release assets (default: GitHub releases)
#   NEET_MANIFEST_BASE  base URL for checksums.txt (release-asset default)
#   NEET_INIT_PORT      temporary port used for first-account creation
#   NEET_USERNAME, NEET_DISPLAY_NAME, NEET_PASSWORD
#                       pre-supplied credentials for non-interactive installs
#
# Safety guarantees:
#   - Never deletes an existing database, uploads directory or user data.
#   - Never overwrites an existing installation without explicit confirmation.
#   - Does not require sudo/root.
#   - Cleans up temporary files on failure.
#   - Does not put passwords in shell history or logs.

set -u

OWNER="vaidantkukreja0934"
REPO="neetplanner"
DEFAULT_VERSION="v1.0.4"
DEFAULT_DIR="${HOME}/neet-planner-release"
DOWNLOAD_BASE="${NEET_DOWNLOAD_BASE:-https://github.com/${OWNER}/${REPO}/releases/download}"
MANIFEST_BASE="${NEET_MANIFEST_BASE:-https://github.com/${OWNER}/${REPO}/releases/download}"
INIT_PORT="${NEET_INIT_PORT:-39333}"

# Embedded trusted checksum for v1.0.0 (the first release, published before the
# release/checksums.txt manifest existed). Newer versions MUST have a manifest.
V1_0_0_SHA256="bda2fc42c8f33989856f6461aebeb47d4c284f2b5de36ebc9df5f26ecce769dd"

VERSION="$DEFAULT_VERSION"
INSTALL_DIR="$DEFAULT_DIR"
YES=0

log()  { printf '\033[1;34m[NeetPlanner]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[NeetPlanner]\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31m[NeetPlanner] ERROR:\033[0m %s\n' "$*" >&2; exit 1; }

# A piped installer (curl … | bash) still normally has an interactive terminal.
# Keep stdin untouched for the script itself; use /dev/tty for all prompts.
# NEET_PROMPT_DEVICE lets tests (or unusual setups) redirect prompts elsewhere.
PROMPT_DEV="${NEET_PROMPT_DEVICE:-/dev/tty}"
HAS_TTY=0
# Keep the "open failed" message quiet without permanently redirecting stderr
# (a redirection on `exec` itself would stay in effect for the whole script).
if { exec 3<"$PROMPT_DEV"; } 2>/dev/null; then
  HAS_TTY=1
fi

prompt_confirm() {
  [ "$YES" -eq 1 ] && return 0
  [ "$HAS_TTY" -eq 1 ] || die "cannot prompt because no terminal is available; re-run interactively or pass --yes."
  printf 'Continue? [y/N] ' >&3
  answer=""
  IFS= read -r answer <&3 || true
  case "$answer" in
    y|Y|yes|YES) return 0 ;;
    *) die "installation cancelled." ;;
  esac
}

usage() {
  cat <<EOF
NeetPlanner installer (Linux/macOS)

Usage: bash install.sh [options]

Options:
  --dir PATH      Install directory (default: ~/neet-planner-release)
  --version VER   Release version to install (default: $DEFAULT_VERSION)
  --yes           Answer yes to prompts (non-interactive)
  -h, --help      Show this help

Environment (advanced):
  NEET_USERNAME NEET_DISPLAY_NAME NEET_PASSWORD   pre-set first-account values
  NEET_DOWNLOAD_BASE NEET_MANIFEST_BASE           override download sources
  NEET_INIT_PORT                                    port for first-account setup
  NEET_PROMPT_DEVICE                               device used for interactive prompts
                                                   (default: /dev/tty)
EOF
}

# ---- argument parsing -----------------------------------------------------
while [ $# -gt 0 ]; do
  case "$1" in
    --dir) INSTALL_DIR="${2:?--dir needs a value}"; shift 2 ;;
    --version) VERSION="${2:?--version needs a value}"; shift 2 ;;
    --yes) YES=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) die "unknown option: $1 (see: bash install.sh --help)" ;;
  esac
done

ASSET="neet-planner-${VERSION#v}.tar.gz"

# ---- prerequisites --------------------------------------------------------
need_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    die "missing required tool: $1. Install it and run this script again."
  fi
}

need_cmd curl
need_cmd tar
if command -v sha256sum >/dev/null 2>&1; then
  SHA256="sha256sum"
elif command -v shasum >/dev/null 2>&1; then
  SHA256="shasum -a 256"
else
  die "missing required tool: sha256sum (or shasum on macOS)."
fi

OS="$(uname -s 2>/dev/null || echo unknown)"
case "$OS" in
  Linux) ;;
  Darwin) ;;
  *) die "unsupported operating system: $OS (supported: Linux, macOS)" ;;
esac

ARCH="$(uname -m 2>/dev/null || echo unknown)"
case "$ARCH" in
  x86_64|amd64|aarch64|arm64|armv7l) ;;
  *) warn "unrecognized architecture '$ARCH'; continuing (Node.js will tell us if it is unsupported)." ;;
esac

# Node.js 22+
if ! command -v node >/dev/null 2>&1; then
  die "Node.js was not found. Install Node.js 22 or newer (https://nodejs.org) and run this script again."
fi
NODE_VERSION="$(node --version 2>/dev/null || true)"
case "$NODE_VERSION" in
  v2[2-9]*|v[3-9][0-9]*) ;;      # v22–v29, v30+
  *) die "Node.js ${NODE_VERSION:-unknown} is too old. NeetPlanner requires Node.js 22 or newer." ;;
esac
log "Node.js $NODE_VERSION detected (required: 22+)."

if ! command -v npm >/dev/null 2>&1; then
  die "npm was not found. Install the Node.js distribution that includes npm and run this script again."
fi
NPM_MAJOR="$(npm --version 2>/dev/null | cut -d. -f1)"
if [ "${NPM_MAJOR:-0}" -lt 10 ] 2>/dev/null; then
  warn "npm ${NPM_MAJOR:-?} is older than 10; it may still work, but npm 10+ is recommended."
fi

# ---- directory handling ---------------------------------------------------
if [ -e "$INSTALL_DIR" ] && [ ! -d "$INSTALL_DIR" ]; then
  die "$INSTALL_DIR exists and is not a directory."
fi
if [ -d "$INSTALL_DIR" ] && [ -n "$(ls -A "$INSTALL_DIR" 2>/dev/null)" ]; then
  warn "$INSTALL_DIR already exists and is not empty."
  warn "Application files will be refreshed, but your data/ and uploads/ directories will be left untouched."
  prompt_confirm
fi
mkdir -p "$INSTALL_DIR" || die "cannot create install directory: $INSTALL_DIR"

# ---- download + checksum --------------------------------------------------
TMP="$(mktemp -d "${TMPDIR:-/tmp}/neet-install.XXXXXX")" || die "cannot create temporary directory."
cleanup() {
  [ -n "${TMP:-}" ] && rm -rf -- "$TMP" 2>/dev/null || true
  [ -n "${INIT_PID:-}" ] && kill "$INIT_PID" 2>/dev/null || true
  [ "$HAS_TTY" -eq 1 ] && exec 3<&- 2>/dev/null || true
  unset USERNAME DISPLAY_NAME PASSWORD PASSWORD_CONFIRM NEET_USERNAME NEET_DISPLAY_NAME NEET_PASSWORD 2>/dev/null || true
}
trap cleanup EXIT INT TERM HUP

log "Downloading $REPO $VERSION ($ASSET) …"
ARCHIVE_URL="${DOWNLOAD_BASE}/${VERSION}/${ASSET}"
if ! curl -fsSL -o "$TMP/$ASSET" "$ARCHIVE_URL"; then
  die "download failed: $ARCHIVE_URL (check the version and your network connection)."
fi

# Resolve the expected checksum: release checksum asset first, embedded v1.0.0 fallback.
EXPECTED_SHA256=""
MANIFEST_URL="${MANIFEST_BASE}/${VERSION}/checksums.txt"
if curl -fsSL -o "$TMP/checksums.txt" "$MANIFEST_URL" 2>/dev/null; then
  EXPECTED_SHA256="$(awk -v a="$ASSET" '$2==a {print $1; exit}' "$TMP/checksums.txt")"
  if [ -z "$EXPECTED_SHA256" ]; then
    die "checksum manifest does not list $ASSET; refusing to continue without verification."
  fi
elif [ "$VERSION" = "v1.0.0" ]; then
  EXPECTED_SHA256="$V1_0_0_SHA256"
else
  die "could not fetch checksum manifest for $VERSION; refusing to install without verification."
fi

ACTUAL_SHA256="$($SHA256 "$TMP/$ASSET" | awk '{print $1}')"
if [ "$ACTUAL_SHA256" != "$EXPECTED_SHA256" ]; then
  die "checksum mismatch for $ASSET (expected $EXPECTED_SHA256, got $ACTUAL_SHA256). Download removed; nothing was installed."
fi
log "Checksum verified ($ACTUAL_SHA256)."

# ---- extract ---------------------------------------------------------------
log "Extracting to $INSTALL_DIR …"
mkdir -p "$TMP/unpack" || die "cannot create staging directory."

# Defense-in-depth path-traversal check (the archive is already checksum-verified):
# reject absolute paths and any '..' component in member names.
LISTING="$(tar -tzf "$TMP/$ASSET" 2>/dev/null)" || die "extraction failed; could not read archive contents; the archive may be corrupt. Nothing was installed."
if [ -n "$(printf '%s\n' "$LISTING" | grep -E '^(/|[A-Za-z]:[\\/])' || true)" ]; then
  die "archive contains absolute paths; refusing to extract. Nothing was installed."
fi
if [ -n "$(printf '%s\n' "$LISTING" | grep -E '(^|/)\.\.(/|$)' || true)" ]; then
  die "archive contains '..' path components; refusing to extract. Nothing was installed."
fi

# Extract into an empty temp staging dir; never extract directly into the install dir.
# --no-same-owner avoids ownership issues; we strip nothing else and copy verified files only.
if ! tar -xzf "$TMP/$ASSET" -C "$TMP/unpack" --no-same-owner; then
  die "extraction failed; the archive may be corrupt. Nothing was installed."
fi
# Reject symlink members (defense-in-depth; official archives contain none).
if [ -n "$(find "$TMP/unpack" -type l)" ]; then
  die "archive contains symbolic links; refusing to install. Nothing was installed."
fi
# The archive has a single top-level directory (e.g. neet-planner-1.0.3/).
# Copy its contents into the install directory, including hidden files.
SRC="$(find "$TMP/unpack" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
if [ -z "$SRC" ]; then
  SRC="$TMP/unpack"
fi
# Verify SRC stays inside staging.
case "$SRC" in "$TMP/unpack"|"$TMP/unpack/"*) ;; *) die "unsafe extraction path; nothing was installed.";; esac
cp -a "$SRC/." "$INSTALL_DIR/" || die "could not copy application files into $INSTALL_DIR."

APP_DIR="$INSTALL_DIR"

# ---- dependencies + build ---------------------------------------------------
log "Installing backend dependencies (npm ci) …"
( cd "$APP_DIR/backend" && npm ci --no-audit --no-fund ) || die "backend dependency installation failed."
log "Installing frontend dependencies (npm ci) …"
( cd "$APP_DIR/frontend" && npm ci --no-audit --no-fund ) || die "frontend dependency installation failed."
log "Building the frontend …"
( cd "$APP_DIR/frontend" && npm run build ) || die "frontend build failed."

# ---- first account -----------------------------------------------------------
DB_FILE="$APP_DIR/data/neet-planner.db"

# 0 if no auth_users row exists (or table/db missing); 1 if at least one account exists.
db_has_user() {
  [ -f "$DB_FILE" ] || return 1
  ( cd "$APP_DIR/backend" && DB_FILE="$DB_FILE" node -e '
const D=require("better-sqlite3");
let u=0, db;
try { db=new D(process.env.DB_FILE,{readonly:true}); u=db.prepare("SELECT 1 FROM auth_users LIMIT 1").get()?1:0; } catch(e){ u=0; }
try { if (db) db.close(); } catch(e){}
process.exit(u?0:1);
' ) 2>/dev/null
}

stop_init() { [ -n "${INIT_PID:-}" ] && kill "$INIT_PID" 2>/dev/null || true; sleep 0.2; }

validate_credentials() {
  case "$USERNAME" in
    '') die "username cannot be empty." ;;
    *[!A-Za-z0-9._-]*) die "invalid username: use only letters, numbers, '.', '_' and '-' (max 64 characters)." ;;
  esac
  [ "${#USERNAME}" -le 64 ] || die "username is too long (maximum 64 characters)."
  [ "${#DISPLAY_NAME}" -le 80 ] || die "display name is too long (maximum 80 characters)."
  [ "${#PASSWORD}" -ge 6 ] || die "password must be at least 6 characters."
  [ "${#PASSWORD}" -le 256 ] || die "password is too long (maximum 256 characters)."
  case "$USERNAME$DISPLAY_NAME$PASSWORD" in
    *$'\n'*) die "credentials cannot contain newlines." ;;
  esac
}

if db_has_user; then
  log "An account already exists at $DB_FILE — skipping first-account creation."
else
  # Collect and validate credentials BEFORE creating a database or starting a server.
  USERNAME="${NEET_USERNAME:-}"
  DISPLAY_NAME="${NEET_DISPLAY_NAME:-}"
  PASSWORD="${NEET_PASSWORD:-}"
  PASSWORD_CONFIRM=""

  if [ -n "$USERNAME" ] && [ -n "$PASSWORD" ]; then
    log "Using first-account values supplied through environment variables."
  elif [ "$HAS_TTY" -eq 1 ]; then
    log "No first-account environment variables found; prompting on the terminal."
    printf 'Username (letters, numbers, . _ -): ' >&3
    IFS= read -r USERNAME <&3 || true
    printf 'Display name (optional, press Enter to skip): ' >&3
    IFS= read -r DISPLAY_NAME <&3 || true
    printf 'Password (6-256 characters, hidden): ' >&3
    IFS= read -rs PASSWORD <&3 || true; printf '\n' >&3
    printf 'Confirm password (hidden): ' >&3
    IFS= read -rs PASSWORD_CONFIRM <&3 || true; printf '\n' >&3
    [ "$PASSWORD" = "$PASSWORD_CONFIRM" ] || die "passwords do not match."
  else
    die "first-account setup requires an interactive terminal or NEET_USERNAME and NEET_PASSWORD (optionally NEET_DISPLAY_NAME). Re-run in a terminal or set those variables; nothing was changed."
  fi

  unset PASSWORD_CONFIRM NEET_USERNAME NEET_DISPLAY_NAME NEET_PASSWORD
  validate_credentials

  CREATED_DB=0
  mkdir -p "$APP_DIR/data" "$APP_DIR/uploads" || die "cannot create data directories."
  [ -f "$DB_FILE" ] || CREATED_DB=1
  log "Initializing the database and creating the first account …"
  # exec makes the backgrounded subshell itself become the node process, so
  # $! (and INIT_PID) is the real server PID that stop_init/cleanup can kill.
  ( cd "$APP_DIR/backend" && \
    exec env DATA_DIR="$APP_DIR/data" UPLOAD_DIR="$APP_DIR/uploads" PORT="$INIT_PORT" HOST=127.0.0.1 \
      node index.js >"$TMP/init-server.log" 2>&1 ) &
  INIT_PID=$!
  OK=0
  for _ in $(seq 1 60); do
    if curl -fsS "http://127.0.0.1:${INIT_PORT}/api/health" >/dev/null 2>&1; then OK=1; break; fi
    sleep 0.5
  done
  if [ "$OK" -ne 1 ]; then
    stop_init
    die "the application did not become ready during setup (see log tail below).\n$(tail -n 5 "$TMP/init-server.log" 2>/dev/null)"
  fi

  # The existing create-user implementation receives credentials on stdin only.
  # They never appear in argv, logs, or files created by this installer.
  printf '%s\n' "$USERNAME" "$DISPLAY_NAME" "$PASSWORD" "$PASSWORD" | \
    ( cd "$APP_DIR/backend" && DATA_DIR="$APP_DIR/data" UPLOAD_DIR="$APP_DIR/uploads" npm run create-user )
  CREATE_OK=$?
  stop_init
  unset USERNAME DISPLAY_NAME PASSWORD
  if [ "$CREATE_OK" -ne 0 ]; then
    # Remove only a database we just created; never delete pre-existing user data.
    if [ "${CREATED_DB:-0}" -eq 1 ]; then
      rm -f -- "$DB_FILE" "$DB_FILE-wal" "$DB_FILE-shm" "$DB_FILE-journal" 2>/dev/null || true
    fi
    die "first-account creation failed. Nothing was changed in your data. Rerun to try again, or run 'cd $APP_DIR/backend && npm run create-user'."
  fi
fi

# ---- done -------------------------------------------------------------------
log "Installation complete."
cat <<EOF

  NeetPlanner $VERSION is installed at: $APP_DIR

  Start it:
      cd "$APP_DIR"
      ./start.sh

  Then open:  http://localhost:3001
  (Sign in with the account you just created.)

  Data locations:
      database   $APP_DIR/data/neet-planner.db
      uploads    $APP_DIR/uploads

  Stop it:
      cd "$APP_DIR"
      ./stop.sh

  More help: https://github.com/$OWNER/$REPO/blob/main/docs/installation.md
EOF
