# NeetPlanner v1.0.2 release notes

**Release date:** 5 December 2026

NeetPlanner v1.0.2 preserves the original NeetPlanner application layout and
workflows, restores the approved visual baseline, and adds a permanent
**Dark-only** appearance plus official NeetPlanner branding. No new application
features, backend APIs, database schema changes, or data-model changes are
introduced.

## Highlights

- **Original layout preserved:** Today, My Week, Chapters, Revision, Tests,
  Progress, Study Tools and Settings keep their original structure,
  responsive behaviour and interactions.
- **Permanent Dark-only theme:** static `data-theme="dark"`, readable palette,
  keyboard focus, reduced-motion support and no Light/System selector. No theme
  `localStorage`, `matchMedia`, or theme initialization script.
- **Official NeetPlanner icon:** canonical SVG plus generated favicon, PWA,
  apple-touch and maskable assets. App login, sidebar and mobile branding use
  the same official mark.
- **Contrast improvements:** readable secondary text, hover/selected/focus
  states, borders and mobile controls without changing layout.
- **Eight updated screenshots:** `docs/screenshots/` contains sanitized actual
  dark-app screenshots for all eight pages, with no personal data.
- **Version 1.0.2:** backend and frontend package versions report `1.0.2`.
- **Safe in-place upgrade:** no database deletion, account migration or upload
  replacement. Back up first. See [upgrade.md](upgrade.md).
- **v1.0.2 installer:** `install.sh` defaults to `v1.0.2`, verifies SHA-256,
  rejects unsafe archives and preserves existing `data/`/`uploads/`.

## Complete chapter data

The current seed remains **89 active chapters**: 31 Physics, 10 Physical
Chemistry, 6 Inorganic Chemistry, 10 Organic Chemistry, 17 Botany and 15
Zoology. The historical 87-chapter reference becomes 89 because one historical
Organic chapter is represented as three chapters (IUPAC Naming, Isomerism, GOC):
+2. Fourteen other chapters are renamed for spelling/grammar only; 49 legacy
records are retained inactive. See [chapter-manifest.md](chapter-manifest.md).

## Security and privacy

Self-hosted single-user SQLite app; no telemetry, no external AI service, no
Ollama, no external font CDN. Passwords use `scrypt` with per-user salt; session
tokens stored hashed; cookies `HttpOnly`, `SameSite=Lax`, optional `COOKIE_SECURE`;
login throttling; CSRF Origin check; CSP and security headers; authenticated
uploads; safe URL/path sanitization; generic errors; unknown `/api/*` JSON 404.
No backend or schema changes in v1.0.2. See [SECURITY.md](../SECURITY.md).

## Upgrade

1. Back up `data/`, `uploads/`, service config and app source.
2. Verify `sqlite3 data/neet-planner.db "PRAGMA integrity_check;"` returns `ok`.
3. Stop only NeetPlanner.
4. Install v1.0.2 source; `npm ci` in `backend/` and `frontend/`; `npm run build`
   in `frontend/`.
5. Restart with same `DATA_DIR`, `UPLOAD_DIR`, `PORT`, `HOST`, `COOKIE_SECURE`.
6. Verify `/api/health`, login, 89 active chapters, data and uploads.

Never delete database or uploads. Rollback restores previous app plus verified
backup; restore DB only if required. See [upgrade.md](upgrade.md) and
[backup-restore.md](backup-restore.md).

## Verification

Executed locally with disposable data before release; production verification
is recorded in the release checklist, not claimed here. Results for this release:

- Backend automated tests: **12/12 passed**.
- Frontend automated tests: **4/4 passed**.
- Frontend lint: **0 errors** (35 pre-existing warnings).
- Production frontend build: **successful** (Vite 6.4.6).
- Documentation checker: **passed**.
- `npm audit`: **0 vulnerabilities** in backend and frontend.
- Gitleaks: **no findings** in working tree or Git history.
- Semgrep `p/ci` and `p/security-audit`: **clean**.
- ShellCheck: **clean** for installer/launchers/tests.
- Installer tests: **passed**.
- Browser testing: **all 8 pages**, desktop + mobile, dark-only persistence,
  no broken images, no console errors in successful runs, no horizontal
  overflow, contrast checks passed. Pixel-level human review was not performed.
- Database compatibility on disposable copies: integrity checks, no FK
  violations, account/chapter/task preservation, no production mutation.
- `git diff --check`: clean.

These checks reduce risk; they do not prove absence of every bug or security
issue.

## Known limitations

- Single-user; no registration, roles or multi-tenancy.
- No password reset; manual local recovery.
- Backup JSON excludes accounts/uploads; full backup required.
- No custom-chapter UI; seeded chapters managed by startup migration.
- Notes are plain text; focus timer not persisted; no multi-device sync.
- No Docker image.
- Permanent Dark-only; no Light/System theme.
- Login throttling is in-memory and resets on backend restart.
- macOS and Windows paths are documented but Linux was the verified platform;
  PowerShell installer is experimental.

## License

[MIT License](../LICENSE).

## Release artifacts

Official repository: https://github.com/vaidantkukreja0934/neetplanner
Tag: `v1.0.2`.

Artifacts (when published): `neet-planner-1.0.2.tar.gz`,
`neet-planner-1.0.2.zip`, `checksums.txt`, source code. SHA-256 checksums are
published in the release `checksums.txt`. Verify with `sha256sum -c` or
`shasum -a 256 -c`. Do not use checksums from other versions.
