# NeetPlanner

**A self-hosted NEET study planner for managing chapters, weekly schedules, revision, assessments and study progress.**

NeetPlanner is a private, single-user web application that keeps your study plan, resources and progress on your own machine. It uses a local SQLite database and local file uploads — there is no external AI service, no cloud account and no required network dependency.

> **Version:** v1.0.0 · **License:** MIT proposed (license file will be added after release approval)

## Why NeetPlanner

- Plan study sessions by date with a flexible week board — no Monday/Sunday lock.
- Track the current NEET syllabus: **89 active chapters** across Physics, Chemistry and Biology.
- Attach lecture links, PDFs, notes, DPPs and other resources to chapters.
- Schedule spaced revision (2 / 7 / 21 / 45 days or a custom interval).
- Record mock tests with subject-wise analysis.
- See streaks, subject progress, chapter progress and 7/30-day activity.
- Use built-in study tools: focus timer, countdown, calculator, quick note and “what next”.
- Export and import a complete planner backup as JSON.
- Run entirely on your own hardware with a single local account.

## Features

| Area | What it does |
|---|---|
| Today | Date-based task list, completion ring, revision queue, reminders and streaks |
| My Week | Custom date range, drag-free task management, weekly targets distributed across chosen days |
| Chapters | Subject tabs, Chemistry/Biology divisions, chapter list, resources and progress counts |
| Revision | Spaced-revision queue with status tracking |
| Tests | Mock-test records with scores, attempts and subject breakdown |
| Progress | Subject/chapter completion, average score, current/best streak and activity strips |
| Study tools | Focus timer, break timer, countdown, calculator, quick notes and revision shortcuts |
| Settings | Profile, avatar, password, active sessions and backup/restore |
| Security | Salted scrypt password hashing, HttpOnly session cookies, login throttling, CSRF origin checks |

## Screenshots

All screenshots show the real application with a generic demo account. Personal names, usernames and profile images have been replaced; EXIF metadata was removed.

| Today | Weekly planner |
|---|---|
| ![Today dashboard](docs/screenshots/today-dashboard.jpg) | ![Weekly planner](docs/screenshots/weekly-planner.jpg) |

| Chapters | Revision |
|---|---|
| ![Chapters](docs/screenshots/chapters.jpg) | ![Revision](docs/screenshots/revision.jpg) |

| Tests | Progress |
|---|---|
| ![Tests](docs/screenshots/tests.jpg) | ![Progress](docs/screenshots/progress.jpg) |

| Study tools | Settings |
|---|---|
| ![Study tools](docs/screenshots/study-tools.jpg) | ![Settings](docs/screenshots/settings.jpg) |

## Technology stack

- **Backend:** Node.js 22+, Express 5, better-sqlite3 (SQLite in WAL mode)
- **Frontend:** React 19, Vite 6
- **Storage:** one SQLite database plus an uploads directory
- **Authentication:** local single account, scrypt password hashing, hashed session tokens
- **Deployment:** run the backend and the built static frontend yourself; Docker is not part of this release

## Requirements

- Node.js **22 or newer** and npm 10 or newer
- A POSIX-compatible shell (Linux/macOS) or Windows with Node.js installed
- Enough disk space for your database and uploads

## Quick start

```bash
git clone <repository-url> neetplanner
cd neetplanner

# Backend
cd backend
npm ci
cd ..

# Frontend
cd frontend
npm ci
npm run build
cd ..

# Start the backend from the repository root (it serves frontend/dist)
cd backend
npm start
```

Open `http://localhost:3001`. On first start the backend creates `data/neet-planner.db`, seeds the 89 active chapters and initializes the schema.

Create the first account from a second terminal:

```bash
cd backend
npm run create-user
```

Enter a username, an optional display name and a password twice. Registration is deliberately **not** exposed over the network; only the first account can be created this way.

Then sign in at `http://localhost:3001`.

## Documentation

- [Installation](docs/installation.md)
- [Configuration](docs/configuration.md)
- [Backup and restore](docs/backup-restore.md)
- [Upgrade guide](docs/upgrade.md)
- [FAQ](docs/faq.md)
- [Chapter manifest and reconciliation](docs/chapter-manifest.md)
- [Release notes](docs/release-notes.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

## Configuration

Configuration is through environment variables. The backend does **not** load `.env` files automatically; export variables in your shell or set them in your process manager. See [.env.example](.env.example) and [docs/configuration.md](docs/configuration.md).

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | Backend HTTP port |
| `HOST` | `0.0.0.0` | Bind address; use `127.0.0.1` behind a reverse proxy |
| `DATA_DIR` | repository `data/` | Directory containing `neet-planner.db` |
| `UPLOAD_DIR` | repository `uploads/` | Directory for uploaded files and avatars |
| `COOKIE_SECURE` | inferred | Set `true` for HTTPS deployments, `false` for local HTTP |

## Backup and restore

NeetPlanner stores your data in `DATA_DIR/neet-planner.db` and your files in `UPLOAD_DIR`.

- **In-app export:** Settings → Backup → **Export backup** downloads a JSON file containing planner data (chapters, tasks, revisions, tests, notes, settings, resources). Accounts and passwords are deliberately excluded.
- **In-app import:** Settings → Backup → **Import backup** replaces planner data on that server. It does not change accounts.
- **Full server backup:** stop the backend, copy both `DATA_DIR` and `UPLOAD_DIR`, then start it again. Copying the SQLite file while the server is running is not a reliable backup.

See [docs/backup-restore.md](docs/backup-restore.md) for step-by-step instructions, including WAL files and restore verification.

## Updating

A routine update must **not** delete the database or uploads directory. Stop the backend, update the source, run `npm ci` in both `backend/` and `frontend/`, rebuild the frontend, and start the backend again. Startup migrations are idempotent and preserve chapter IDs. See [docs/upgrade.md](docs/upgrade.md).

## Development

```bash
# Terminal 1: backend API
cd backend && npm start

# Terminal 2: Vite dev server with /api proxy
cd frontend && npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:${PORT:-3001}`. You still need the backend running for login and data.

Run checks:

```bash
cd backend && npm test
cd frontend && npm test && npm run lint && npm run build
```

## Security notes

- Passwords are hashed with `scrypt` using a per-user random salt; plaintext passwords are never stored.
- Session tokens are random and stored only as SHA-256 hashes; cookies are `HttpOnly` and `SameSite=Lax`.
- Behind HTTPS, set `COOKIE_SECURE=true` (or terminate TLS at a proxy that sends `X-Forwarded-Proto: https`). For local HTTP, set `COOKIE_SECURE=false`.
- State-changing requests are rejected when the `Origin` header does not match the host.
- Response headers include `nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, COOP and a restrictive CSP.
- Uploads are limited to an allowlist of common document/image/media/archive extensions and a 100 MB size cap.
- Login attempts are throttled per IP address (10 failures → 15-minute lockout).
- NeetPlanner is intended for a trusted single-user deployment. Do not expose it directly to the public internet without TLS and access controls.

Report security issues privately as described in [SECURITY.md](SECURITY.md).

## Known limitations

- Single-user application; there is no self-registration or multi-user role model.
- Backup JSON excludes accounts, avatars and uploaded files; use a full directory backup for disaster recovery.
- The focus timer is local to the browser; completed focus sessions are not persisted.
- Notes are plain text, not Markdown-rendered.
- Custom chapters are not supported through the UI. The chapter seed is maintained in source; startup migrations rename legacy rows in place and deactivate legacy syllabus records rather than deleting them.
- Docker deployment is not provided or tested in v1.0.0.

## Contributing

Contributions should keep the single-file frontend and small Express backend architecture intact. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

MIT is the proposed license for this release. The final `LICENSE` file will be added only after explicit release approval. Until then, the source is provided for review and verification, not as a published licensed release.
