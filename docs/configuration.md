# Configuration

NeetPlanner is configured entirely through environment variables. The backend does **not** read `.env` files automatically; export the variables in your shell, systemd unit or process manager before starting the backend. A reference template is in [`.env.example`](../.env.example).

## Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Port the backend listens on. The Vite dev proxy uses the same value. |
| `HOST` | `0.0.0.0` | Bind address. Use `127.0.0.1` when a reverse proxy terminates TLS. |
| `DATA_DIR` | `<repo>/data` | Directory containing `neet-planner.db` (and SQLite WAL files). Created if missing. |
| `UPLOAD_DIR` | `<repo>/uploads` | Directory for uploaded files and avatars. Created if missing. |
| `COOKIE_SECURE` | inferred | `true` marks session cookies Secure (HTTPS); `false` keeps them working over plain HTTP. If unset, NeetPlanner uses `req.secure` or `X-Forwarded-Proto: https`. |

### Relative paths

If `DATA_DIR` or `UPLOAD_DIR` is relative, it is resolved from the **current working directory where you start the backend**, not from the repository root. To avoid surprises, use absolute paths in service definitions:

```bash
PORT=3001 \
HOST=127.0.0.1 \
DATA_DIR=/srv/neetplanner/data \
UPLOAD_DIR=/srv/neetplanner/uploads \
COOKIE_SECURE=true \
npm start
```

Run that command from `backend/` or set the working directory in your process manager.

### Cookie security

- **Local HTTP:** use `COOKIE_SECURE=false` (or leave it unset on localhost). The cookie is `HttpOnly` and `SameSite=Lax` in all cases.
- **HTTPS / reverse proxy:** use `COOKIE_SECURE=true`. If TLS terminates at a proxy, either set this explicitly or make sure the proxy sends `X-Forwarded-Proto: https`.
- If the value is anything other than `true`, it is treated as `false`.

The cookie name is `neet_planner_session`. For upgrade compatibility, the previous `jarvis_neet_session` cookie is still accepted until it expires; old cookies are cleared on logout.

### Using the launcher scripts

The included `./start.sh` and `./stop.sh` scripts pass the same environment
variables through. For example, to run on port 3002 with data elsewhere:

```bash
PORT=3002 DATA_DIR=/srv/neetplanner/data ./start.sh
```

The launcher defaults to the folder's `data/` and `uploads/` when the variables
are unset.

## Application settings

User-facing preferences (theme-related settings, planner preferences and similar values) are stored in the `settings` table and edited in the Settings page. They are included in backup JSON. They are not environment variables.

## What is not configurable

- The session lifetime is fixed at 30 days.
- Login throttling is fixed at 10 failures per IP per 15 minutes, held in memory.
- Upload size is capped at 100 MB and the extension allowlist is built into the backend.
- The NEET chapter seed lives in source and is applied by idempotent startup migrations. There is no custom-chapter configuration file.

## Example: systemd-style environment

This is an example only; only direct `npm start` was verified for v1.0.0.

```ini
[Service]
WorkingDirectory=/srv/neetplanner/backend
Environment=PORT=3001
Environment=HOST=127.0.0.1
Environment=DATA_DIR=/srv/neetplanner/data
Environment=UPLOAD_DIR=/srv/neetplanner/uploads
Environment=COOKIE_SECURE=true
ExecStart=/usr/bin/npm start
Restart=on-failure
```

Keep this file and any secrets out of the public repository.
