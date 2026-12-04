# Installation

This guide installs NeetPlanner from source on a fresh machine. It assumes no existing database, no existing account and no private infrastructure. It has been verified from a clean clone using Node.js 22.

## 1. Requirements

- **Node.js 22 or newer** (`node --version`)
- **npm 10 or newer** (`npm --version`)
- A terminal and a modern web browser
- About 100 MB of free disk space for dependencies, plus space for your own uploads

NeetPlanner does **not** require:

- Docker
- Ollama or any AI service
- Tailscale or a VPN
- A cloud account
- A pre-existing database
- Any personal server path

## 2. Get the source

```bash
git clone <repository-url> neetplanner
cd neetplanner
```

If you received a source archive instead:

```bash
unzip neetplanner-v1.0.0-source.zip
cd neetplanner-v1.0.0
```

## 3. Install dependencies

Run these commands from the repository root:

```bash
cd backend
npm ci
cd ../frontend
npm ci
cd ..
```

`npm ci` uses the committed lockfiles and installs exactly the tested dependency versions.

## 4. Build the frontend

```bash
cd frontend
npm run build
cd ..
```

The build writes `frontend/dist/`. The backend serves that directory automatically. Do not edit files inside `dist/`; rebuild instead.

## 5. Start the backend once to initialize the database

Run from the repository root:

```bash
cd backend
npm start
```

You should see a line like:

```
NEET Planner running on http://127.0.0.1:3001
```

On first start NeetPlanner creates:

- `data/neet-planner.db` — the SQLite database
- `uploads/` — uploaded files and avatars
- The full schema, including 89 active NEET chapters

Leave the server running for the next step, or stop it with `Ctrl+C` and restart it.

## 6. Create the first account

In a **second terminal**, from the repository root:

```bash
cd backend
npm run create-user
```

The script asks for:

1. Username (letters, numbers, dot, underscore or hyphen; 1–64 characters)
2. Display name (optional, up to 80 characters)
3. Password (at least 6, at most 256 characters)
4. Password confirmation

For non-interactive setup, pipe exactly four lines:

```bash
printf 'student\nDemo Student\nmy-password\nmy-password\n' | DATA_DIR=../data npm run create-user
```

Account creation is intentionally a local command. There is no public registration endpoint, and the script refuses to run once any account exists.

## 7. Sign in

Open <http://localhost:3001> and sign in with the username and password you created.

## 8. Verify the installation

```bash
curl http://localhost:3001/api/health
```

Expected response includes `{"ok":true}`. The chapter seed has been verified as:

| Division | Chapters |
|---|---:|
| Physics | 31 |
| Physical Chemistry | 10 |
| Inorganic Chemistry | 6 |
| Organic Chemistry | 10 |
| Botany | 17 |
| Zoology | 15 |
| **Total** | **89** |

See [chapter-manifest.md](chapter-manifest.md) for the full chapter-by-chapter list.

## Where files live

| Path | Contents |
|---|---|
| `data/neet-planner.db` | SQLite database (study data and accounts) |
| `data/neet-planner.db-wal`, `data/neet-planner.db-shm` | SQLite WAL files while the server runs |
| `uploads/` | Uploaded resources, test PDFs and avatars |
| `frontend/dist/` | Built static frontend |
| `backend/index.js` | Backend entry point |

You can change the data and upload locations with `DATA_DIR` and `UPLOAD_DIR`. See [configuration.md](configuration.md). Relative paths are resolved from the directory where you start the backend.

## Development mode (optional)

For frontend hot reload, run the backend and Vite separately:

```bash
# Terminal 1
cd backend && npm start

# Terminal 2
cd frontend && npm run dev
```

Vite proxies `/api` to `http://localhost:${PORT:-3001}`. The backend must be running for login and data.

## Production notes

Only **direct `npm start`** was verified for this release. For a long-running deployment, run the backend under your preferred process manager and place it behind a TLS-terminating reverse proxy if it is reachable beyond localhost.

- Bind `HOST=127.0.0.1` when a reverse proxy handles connections.
- Set `COOKIE_SECURE=true` for HTTPS deployments, or `false` for local HTTP.
- Keep `data/` and `uploads/` on persistent storage and include them in backups.
- Never expose the raw database or uploads directory over a public web server.

## Troubleshooting

| Symptom | What to check |
|---|---|
| `Database not found` from `create-user` | Start the backend once first so it can create `data/neet-planner.db`. Use the same `DATA_DIR` for both commands. |
| Login page loads but sign-in fails | Confirm you created an account with the same `DATA_DIR`, and check the backend terminal for errors. |
| Frontend shows a blank page | Run `npm run build` in `frontend/`; the backend serves `frontend/dist/`. |
| Port 3001 is in use | Set `PORT=3002` for the backend and restart; the Vite dev proxy follows `PORT`. |
| Uploads fail | Check `UPLOAD_DIR` permissions and that the file extension is on the allowlist and at most 100 MB. |
| Cookies do not stick behind HTTPS | Set `COOKIE_SECURE=true` or ensure the proxy sends `X-Forwarded-Proto: https`. |

For more, see [faq.md](faq.md).
