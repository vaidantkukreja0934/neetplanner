# Backup and restore

Your data lives in two places:

- `DATA_DIR/neet-planner.db` — accounts, study data and settings
- `UPLOAD_DIR/` — uploaded resources, test PDFs and avatars

There are two backup methods. Use both: the in-app JSON export for portable planner data, and a full directory copy for disaster recovery.

## Method 1 — In-app JSON export (planner data)

1. Sign in.
2. Go to **Settings → Backup**.
3. Click **Export backup**.
4. Save the downloaded `neet-planner-backup-YYYY-MM-DD.json` somewhere safe.

The JSON contains these tables:

- `subjects`, `chapters`
- `study_weeks`, `weekly_targets`, `tasks`
- `resources`, `revisions`, `tests`, `notes`
- `settings`

It deliberately **does not** contain:

- user accounts, password hashes or sessions
- avatars or uploaded files

The export is useful for moving planner data to another installation with the same account, but it is not a complete server backup.

### Import

1. Sign in to the destination installation.
2. Go to **Settings → Backup**.
3. Choose the JSON file and click **Import backup**.
4. Confirm the warning: import **replaces** planner data on that server.
5. Reload the page.

Import keeps the current account, password and sessions. It sanitizes stored URLs and upload paths during import. Uploaded files themselves are not transferred; copy `UPLOAD_DIR` separately if you need them.

## Method 2 — Full server copy (recommended for disaster recovery)

The SQLite database uses WAL mode. Do not copy only `neet-planner.db` while the server is running: recent changes may be in `neet-planner.db-wal`.

1. Stop the backend cleanly (`Ctrl+C` or stop your service).
2. Copy the data and upload directories:

```bash
tar -czf neetplanner-full-backup-$(date +%F).tar.gz \
  data uploads
```

If you use custom paths:

```bash
tar -czf neetplanner-full-backup-$(date +%F).tar.gz \
  /srv/neetplanner/data /srv/neetplanner/uploads
```

3. Store the archive outside the server.
4. Start the backend again.

This preserves accounts, passwords, sessions, study data, settings, uploaded files and avatars.

## Restore

### Full restore

1. Stop the backend.
2. Move any existing `data/` and `uploads/` directories aside (do not delete them until the restore is verified).
3. Extract the archive so that `data/` and `uploads/` are back in their original locations.
4. Start the backend.
5. Sign in and check Today, Chapters, Progress and Settings.

Example:

```bash
mv data data.before-restore
mv uploads uploads.before-restore
tar -xzf neetplanner-full-backup-2026-12-04.tar.gz
cd backend && npm start
```

### Restore planner data only

1. Complete a fresh installation and create an account.
2. Sign in.
3. Settings → Backup → **Import backup** and select the JSON file.
4. Copy the old `uploads/` directory into place if you need uploaded files.
5. Verify chapters, tasks and resources.

## Verify a backup

On a disposable copy, confirm:

- The account can still sign in (full backup only).
- The 89 active chapters are present.
- Tasks, revisions, tests and notes are present.
- Uploads open from Resources and Tests.
- Settings values are unchanged.

```bash
sqlite3 data/neet-planner.db "PRAGMA integrity_check;"
sqlite3 data/neet-planner.db "SELECT COUNT(*) FROM chapters WHERE active=1;"
```

Expected chapter count: `89`.

> The `sqlite3` command is a small CLI tool. If it is not installed, verify the
> same things by signing in and checking the Chapters page (89 chapters) instead.

## Schedule

Back up before every upgrade and at a regular interval that matches how much work you are willing to lose. Store at least one backup off the machine.

## What a routine upgrade must never do

A normal update must **not** delete `neet-planner.db`, `uploads/` or any account. If an upgrade asks you to delete the database, stop and follow [upgrade.md](upgrade.md) instead.
