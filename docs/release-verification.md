# Release verification instructions

These steps verify a NeetPlanner source checkout independently of any personal infrastructure. Run them on a clean clone before accepting a release.

## 1. Clean clone

```bash
git clone <repository-url> neetplanner-verify
cd neetplanner-verify
git status --short   # must be empty
```

Use a disposable directory. Do not point any command at an existing installation.

## 2. Install and lint

```bash
cd backend && npm ci && cd ..
cd frontend && npm ci && cd ..
cd frontend && npm run lint && cd ..
```

Expected: clean installs; ESLint reports **0 errors** (existing non-blocking warnings are documented in the final report).

## 3. Automated tests

```bash
cd backend && npm test && cd ..
cd frontend && npm test && cd ..
```

Both suites create temporary databases and use a random local port. They must not touch production paths.

## 4. Production build

```bash
cd frontend && npm run build && cd ..
```

Expected: no build errors or CSS warnings; `frontend/dist/index.html` exists.

## 5. Dependency audit

```bash
cd backend && npm audit && cd ..
cd frontend && npm audit && cd ..
```

Expected: `found 0 vulnerabilities` in both.

## 6. Fresh installation smoke test

```bash
TMP=$(mktemp -d)
mkdir -p "$TMP/data" "$TMP/uploads"
cd backend
DATA_DIR="$TMP/data" UPLOAD_DIR="$TMP/uploads" PORT=3999 HOST=127.0.0.1 \
  COOKIE_SECURE=false npm start &
SERVER=$!
sleep 1
curl -fsS http://127.0.0.1:3999/api/health
printf 'student\nDemo Student\nverification-pass\nverification-pass\n' | \
  DATA_DIR="$TMP/data" UPLOAD_DIR="$TMP/uploads" npm run create-user
kill $SERVER
cd ..
```

Then confirm the chapter seed in the disposable database:

```bash
sqlite3 "$TMP/data/neet-planner.db" \
  "SELECT COUNT(*) FROM chapters WHERE active=1;"
```

Expected: `89`.

## 7. Secret scanning

```bash
gitleaks detect --source . --log-opts '--all'
gitleaks detect --no-git --source .
```

Expected: no findings in Git history or working tree.

## 8. Screenshots and documentation

- Confirm `docs/screenshots/` contains the eight required filenames.
- Open each image and confirm no real name, username or personal photo appears.
- Check image metadata: `exiftool docs/screenshots/*.jpg` should show no GPS, camera or personal metadata.
- Confirm every README link resolves and every screenshot path exists.

## 9. Infrastructure independence

Search the release tree for private hosts, IPs, usernames, paths and tokens:

```bash
grep -RInE 'tailscale|ollama|192\.168\.|10\.0\.|vaidant|homelab' \
  --exclude-dir=node_modules --exclude-dir=.git .
```

Expected: no matches outside historical/neutral documentation references (there should be none).

## 10. Checksums

If a source archive is provided, verify its SHA-256:

```bash
sha256sum -c SHA256SUMS
```

Expected: `OK`.

## Status meanings used in the release report

- **PASSED** — command/test ran successfully on this machine.
- **FAILED** — command/test ran and did not meet expectations.
- **NOT TESTED** — not executed; no claim is made.
- **REQUIRES APPROVAL** — implementation is ready but publishing/deployment needs explicit owner approval.
