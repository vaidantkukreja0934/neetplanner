# Changelog

All notable changes to NeetPlanner are recorded here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added (first public release)

- Original self-hosted planner: tasks, weekly targets, syllabus chapters,
  resources, tests, spaced revision, notes, focus sessions, progress/streaks.
- Authentication with scrypt password hashing, HttpOnly session cookies,
  session listing and revocation, and login throttling.
- Local file uploads (documents, images, video, audio) for resources and test
  PDFs, served only to authenticated users.
- Backup export/import as JSON (credentials excluded).
- Optional local AI chat via Ollama.
- First-account CLI (`backend/scripts/create-user.js`); no network-facing
  registration.
- Configuration via environment variables (`PORT`, `HOST`, `DATA_DIR`,
  `UPLOAD_DIR`) instead of hardcoded machine paths.
- Basic hardening: `X-Content-Type-Options: nosniff`, `Referrer-Policy`,
  upload extension allowlist, protected uploads.
- Developer tooling: Vite dev proxy for `/api`, ESLint setup, docs.
