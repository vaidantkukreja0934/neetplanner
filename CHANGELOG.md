# Changelog

All notable changes to NeetPlanner are recorded here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Local, not-yet-published changes. The published `v1.0.0` and `v1.0.1` releases are unchanged. Provisional v1.0.2 visual redesign is local only.

### Added
- Full Light/Dark/System appearance with `localStorage`, system listener and no-flash initialization.
- Official NeetPlanner logo applied to app, favicon, PWA icons and branding; canonical SVG and generated derivatives.
- Professional redesign: clean tokens, restrained pastel accents, no purple/glass, accessible focus/contrast/motion, responsive layouts, actual light/dark screenshots, `PRODUCT.md`, `DESIGN.md`.
- `install.sh` one-command Linux/macOS installer (experimental `install.ps1`
  for Windows; manual install remains), with official-source-only download,
  SHA-256 verification (fail-closed; embedded `v1.0.0` fallback), archive
  path-traversal rejection, symlink rejection, safe existing-directory handling,
  temporary cleanup on success/failure/interruption, `npm ci`, frontend build,
  temporary first-account setup, and no `sudo`/`rm -rf` of user data. Secure
  non-echoed password entry; no password in argv. Failed first-account creation
  removes only a database created by this run.
- `start.sh` / `stop.sh` launchers with PID handling, duplicate-start
  protection, health checks, PID-reuse protection, and stop-only-own-process.
- `release/checksums.txt`, professional README redesign, expanded docs
  (installation, configuration, backup/restore, upgrade, FAQ, release notes,
  release verification, chapter manifest, contributing, security, changelog),
  reusable branding assets, `tests/check-docs.js`, `tests/installer.sh`,
  CI checks for docs/shell/installer.

### Notes
- Nothing published; no push/tag/release. Production untouched.

## [1.0.0] - 2026-12-04

First public release.

### Added

- Professional documentation set: installation, configuration, backup/restore, upgrade, FAQ, chapter manifest and release verification.
- Eight sanitized application screenshots with personal identity and EXIF metadata removed.
- Automated backend API tests (`node:test`) covering auth, authorization, chapters, planning, revisions, tests, notes, progress, uploads, backup/restore and chapter migration.
- Automated frontend smoke tests (`node:test`) covering page structure, safe links and setup guidance.
- GitHub Actions CI: clean installs, lint, backend/frontend tests, production build, dependency audit and Gitleaks secret scanning.
- `COOKIE_SECURE` configuration for HTTPS deployments, with auto-detection from `req.secure` / `X-Forwarded-Proto` when unset.
- Explicit chapter reconciliation documenting the historical 87-chapter reference and the current 89-chapter seed.
- First-account guidance on the login screen and in the installation guide.

### Changed

- Chapter migration now renames legacy rows in place before matching, preserving chapter IDs and linked tasks/resources/revisions when known historical names are upgraded.
- Session cookie renamed to `neet_planner_session`; the previous `jarvis_neet_session` is still read for a smooth upgrade.
- Login throttling, validation and dummy scrypt work for missing users reduce enumeration and oversized-input risks.
- API errors now return generic messages; unknown `/api/*` routes return JSON 404 instead of the SPA.
- Progress totals no longer double-count chapters when resources exist.
- Weekly rebalance uses IST-safe ISO date iteration and reports an accurate moved count.
- Frontend blocks unsafe `javascript:` links from stored resource/test URLs.
- Dev dependency updates resolve all `npm audit` findings (0 vulnerabilities in backend and frontend).
- README rewritten for a professional open-source presentation with all eight screenshots.

### Fixed

- Backup import failed with `FOREIGN KEY constraint failed` because `weekly_targets` was imported after `tasks`; table order corrected.
- Settings backup import called `/api/backup/import` through a helper that already prepends `/api`, producing `/api/api/...`; corrected.
- Vite CSS syntax warning caused by a stray `};` in `frontend/src/style.css`.
- Task move accepted arbitrary non-date input; now validates `YYYY-MM-DD`.
- Brand footer said NEET 2026 while the rest of the UI says NEET 2027; aligned to NEET 2027.
- Removed unused frontend variables/props and the dead `focus_sessions` table/backup entry.

### Security

- Added `Origin` host checks for state-changing requests (CSRF hardening).
- Added `X-Frame-Options: DENY`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and a restrictive Content-Security-Policy.
- Generic 500 responses prevent schema/internal error disclosure.
- Backup import sanitizes stored URLs and upload paths.
- Uploaded files remain authenticated-only and extension-allowlisted.

### Known limitations

- Single-user application; no self-registration or multi-user roles.
- Backup JSON excludes accounts, avatars and uploaded files; use a full directory backup for disaster recovery.
- Focus sessions are browser-local and not persisted.
- Notes are plain text.
- Custom chapters are not available through the UI.
- Docker deployment is not provided or tested in v1.0.0.

## [Unreleased]

### Added

- One-command installer `install.sh` (Linux/macOS) with checksum verification, existing-install protection and first-account setup.
- Experimental PowerShell installer `install.ps1` (Windows) for review, not yet verified on Windows.
- `start.sh` / `stop.sh` launcher scripts with PID tracking so only the instance started by the launcher is stopped.
- `release/checksums.txt` manifest used by the installer for archive verification.
- Branding assets under `assets/branding/` and README logo header.

### Changed

- README redesigned as a professional landing page (logo, badges, features, all eight screenshots, one-command installation, docs table).
- Installation guide rewritten with one-command, manual (Linux/macOS/Windows) and experimental installer paths, plus a safe-uninstall section.
- FAQ expanded with beginner questions (internet/AI/Docker, data location, password reset, move machines, uninstall, multi-user, custom chapters).
- Release verification guide now references the real repository and the checksum manifest, and documents installer verification.
- Fixed verification test counts (backend 12/12, frontend 4/4) across docs.
