# Changelog

All notable changes to NeetPlanner are recorded here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

No changes yet. Published v1.0.0, v1.0.1, v1.0.2 and v1.0.3 artifacts are unchanged.

## [1.0.4] - Release candidate (not published)

### Fixed

- Restored the exact official black-and-white target-and-arrow NeetPlanner SVG
  across the app, README, favicon, browser metadata, PWA icons and branding
  assets; removed the incorrect cube artwork.
- Fixed Linux installer first-account failure under `curl … | bash`: the
  installer now detects a controlling terminal with `/dev/tty`, prompts there,
  and leaves script stdin untouched.
- Added hidden password entry, confirmation, and credential validation matching
  `backend/scripts/create-user.js` before any database is created.
- Kept automated installation through `NEET_USERNAME`, `NEET_PASSWORD` and
  optional `NEET_DISPLAY_NAME`; missing credentials fail early and safely.
- Aligned the experimental PowerShell installer with the Linux credential flow
  and removed obsolete `-Password` documentation.
- Removed external Google Fonts requests so offline/privacy documentation is
  accurate.
- Fixed installer init-server cleanup so the temporary first-account server is
  always stopped (the backgrounded PID is now the real node process).
- Pinned the installer test suite to a dedicated init-server port so tests are
  independent of other processes that might listen on the default port.

### Changed

- Updated version references and installer defaults to `v1.0.4` for the local
  release candidate; no new tag or release was created.
- No layout redesign, Dark-only theme change, backend API change, database
  schema change, or user-data migration.

## [1.0.3] - 2026-12-05

### Fixed

- Corrected `install.sh` checksum-manifest resolution and `NEET_MANIFEST_BASE`.
- Updated Linux/macOS and experimental PowerShell installer defaults to `v1.0.3`.
- Corrected PowerShell checksum release-asset lookup, removed insecure `-Password`, and prevented duplicate copying.
- Rejected impossible calendar dates such as `2026-02-31`.
- Corrected responsive tablet and collapsed-sidebar logo sizing; `<img>` and `<svg>` logos share the same treatment.
- Added explicit username/password accessible names on login.
- Corrected PWA `background_color` and `theme_color` to `#121212`.
- Corrected README grammar, font-claim wording, release wording, and version references.
- Preserved published v1.0.0, v1.0.1 and v1.0.2 artifacts unchanged.

### Changed

- Version references updated to `1.0.3`; backend/frontend package versions and lockfiles report `1.0.3`.
- Installer default version is `v1.0.3`.
- No application redesign; permanent Dark-only appearance and official black `#111111` + white `#FFFFFF` cube branding retained.
- No backend API or SQLite schema changes.

## [1.0.2] - 2026-12-05

### Added

- Permanent Dark-only appearance. No Light/System selector, `matchMedia`, or
  theme `localStorage`; static `data-theme="dark"` before first paint.
- Official NeetPlanner icon and branding on app logo, favicon, PWA icons,
  apple-touch-icon and maskable icon. Canonical source:
  `assets/branding/neet-planner-logo.svg`.
- Updated eight sanitized, actual dark-app screenshots in `docs/screenshots/`.
- `docs/appearance.md`.
- One-command installer updates for v1.0.2 and verified release-checksum asset
  lookup; experimental PowerShell installer remains experimental.
- Accurate v1.0.2 release notes, in-place upgrade and rollback documentation.

### Changed

- Restored original NeetPlanner layout and workflows; no application redesign.
- Applied readable dark palette and contrast improvements only.
- Version references updated to `1.0.2`; `backend/package.json` and
  `frontend/package.json` report `1.0.2`.
- Installer default version is `v1.0.2`; `release/checksums.txt` historical
  v1.0.0 values are not used for v1.0.2. v1.0.2 uses published `checksums.txt`
  release asset.

### Fixed

- Removed invalid CSS and hue-biased/purple remnants; corrected contrast issues.
- Removed `frontend/public/theme-init.js`, `PRODUCT.md`, `DESIGN.md`, and
  `docs/screenshots-v1.0.2` leftovers.
- Corrected documentation inaccuracies: no external font CDN, no automatic
  first-account web registration, accurate uninstall/data-preservation notes.

### Security

- No backend/API/database schema changes in v1.0.2. Existing startup migrations
  remain idempotent and preserve data.
- Dependency audit, secret scanning and static analysis results are documented
  in [release-notes.md](docs/release-notes.md).

## [1.0.1] - 2026-12-04

Published hardened installer, launchers, branding and documentation release.
See the v1.0.1 tag and release artifacts; artifacts are not rewritten.

## [1.0.0] - 2026-12-04

First public release. 89 active NEET chapters; 87→89 organic split; 14 renames;
49 legacy inactive records retained. Backend tests 12/12; frontend tests 4/4;
production build successful; npm audit 0; Gitleaks no findings; Semgrep clean.
Single-user; no custom-chapter UI; plain-text notes; focus timer not persisted;
no Docker. See v1.0.0 tag and `docs/chapter-manifest.md`.
