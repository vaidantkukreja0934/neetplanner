# NeetPlanner

A self-hosted personal study planner for NEET (and other exam) preparation.
Plan daily tasks, weekly targets, track chapters, resources, tests, spaced
revision, notes, focus sessions, and progress streaks — all on your own
server, with your data stored in a single SQLite file.

Built as a private home-lab app, released as open source. It is **single-user
or family-scale by design**: there is one login, no roles, and no multi-tenant
isolation.

## Features

- **Daily planning** — tasks with quantities, fixed/locked days, estimated
  minutes, notes, and a one-click mark-done.
- **Weekly targets** — plan a target across chosen days; the server generates
  per-day tasks automatically and can rebalance remaining tasks.
- **Syllabus & chapters** — the NEET Physics / Chemistry / Biology chapter
  list is seeded on first run; chapters can be attached to tasks, resources,
  revisions, and notes.
- **Resources** — store links (YouTube, Nextcloud, Google Drive, …) and local
  file uploads per chapter (PDF, images, video, audio, archives).
- **Tests** — record mocks with subject-wise marks, PDFs, and analysis.
- **Spaced revision** — due-dates with intervals (2/7/21/45 days or custom).
- **Notes** — simple markdown-ish text notes per chapter.
- **Progress & streaks** — subject/chapter totals, current and best streaks,
  last 30 days activity.
- **Focus timer** — simple session tracker.
- **Local AI chat** — optional: answers from a local [Ollama](https://ollama.com)
  instance; nothing leaves your machine.
- **Backup** — export/import the whole planner as JSON (login credentials are
  never included).
- **Auth** — scrypt password hashing with per-user salts, HttpOnly session
  cookies, session listing/revocation, avatar uploads, and login throttling.

## Privacy

Everything runs on your own machine. The only external requests are optional:
Google Fonts (frontend) and your local Ollama instance (chat). No analytics,
no telemetry, no third-party storage. **Uploaded files and study data are
private** — they are served only to logged-in users.

## Technology stack

| Layer | Choice |
| --- | --- |
| Backend | Node.js ≥ 22, Express 5 |
| Database | SQLite via better-sqlite3 (WAL mode, one file) |
| Frontend | React 19, Vite 6 |
| Auth | scrypt (crypto), HttpOnly + SameSite=Lax session cookie |

## Requirements

- Node.js **22** or newer (18 may work but is not tested)
- npm
- A machine that can run a Node server (Linux/macOS/Windows)
- Optional: [Ollama](https://ollama.com) with a small model (e.g. `gemma3:1b`)
  for the chat feature

## Quick start

```bash
git clone <your-fork-or-release-url> neet-planner
cd neet-planner

# 1. Backend dependencies
cd backend
npm ci
cd ..

# 2. Frontend dependencies + build
cd frontend
npm ci
npm run build
cd ..

# 3. Start the backend (also serves the built frontend)
cd backend
npm start
# -> http://localhost:3001
```

> The database schema and NEET chapter list are created automatically on the
> first start. No database setup step is needed.

### First user

There is intentionally **no registration page** — accounts are created with a
CLI script before first login:

```bash
cd backend
npm run create-user
# then enter username, display name, password (twice)
```

The script refuses to run once a user already exists.

Then open `http://localhost:3001`, log in, and start planning.

> Note: session cookies are not marked `Secure` (the app works over plain
> HTTP). If you expose it beyond localhost, put it behind HTTPS (see
> [Deployment](#deployment)).

## Configuration

All settings are environment variables; nothing is hardcoded to any machine.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | HTTP port |
| `HOST` | `0.0.0.0` | Bind address |
| `DATA_DIR` | `<repo>/data` | Where the SQLite database lives |
| `UPLOAD_DIR` | `<repo>/uploads` | Where uploaded files live |

Example:

```bash
PORT=8080 HOST=127.0.0.1 DATA_DIR=/srv/neet/data UPLOAD_DIR=/srv/neet/uploads npm start
```

A template is provided in `.env.example`.

## Development

```bash
# Terminal 1 — backend (auto-reload not included; restart manually)
cd backend && npm start

# Terminal 2 — frontend dev server with API proxy to :3001
cd frontend && npm run dev
# -> http://localhost:5173
```

The Vite dev server proxies `/api` to the backend, so no CORS setup is needed.

Lint:

```bash
cd frontend && npm run lint
```

Build (creates `frontend/dist`, which the backend serves):

```bash
cd frontend && npm run build
```

### Project layout

```
backend/
  index.js            # Express app (API + auth + uploads + static frontend)
  scripts/create-user.js  # First-account CLI
  package.json
frontend/
  src/main.jsx        # The whole React app (single file)
  src/style.css
  vite.config.js      # Dev proxy for /api
  index.html
```

## Deployment

The simplest production setup is the same as Quick start: run `npm start` in
`backend/` and keep the machine patched.

For anything beyond localhost:

- **HTTPS** — terminate TLS with a reverse proxy (Caddy, nginx, Traefik) and
  set `HOST=127.0.0.1` so the app itself only listens locally. If you want the
  cookie `Secure` flag, set it behind HTTPS.
- **Service supervision** — run under systemd or similar; `npm start` is the
  only command.
- **Backups** — the database is `data/neet-planner.db` (plus `-wal`/`-shm`
  while running). Copy the file (or use the in-app **Export backup** JSON)
  regularly. Stop the service before copying the raw file, or use the JSON
  export.
- **Uploads** — `uploads/` holds user files; back them up with the database.

## Optional: local AI chat

Install [Ollama](https://ollama.com), pull a small model, and the chat feature
will work automatically:

```bash
ollama pull gemma3:1b
```

The backend calls `http://127.0.0.1:11434/api/generate` (configurable only by
code — see `backend/index.js`). If Ollama is unavailable, the chat shows a
friendly error; everything else keeps working.

## Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| `Database not found` from `create-user` | Start the server once first so the schema is created |
| `A user already exists` from `create-user` | The app only allows one initial account by design |
| Login returns `Too many attempts` | 10 failed logins per IP in 15 minutes; wait and retry |
| Upload fails with `Unsupported file type` | Only `.pdf .jpg .jpeg .png .webp .mp4 .webm .mp3 .m4a .zip .doc/.docx .ppt/.pptx .xls/.xlsx .txt` are allowed |
| Chat says "Local AI is unavailable" | Ollama not running / model not pulled |
| Files return 401 | Uploaded files require login — check your session |

## License

MIT — see [LICENSE](LICENSE).
