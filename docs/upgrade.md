# Upgrade guide

NeetPlanner upgrades are in-place. **Never delete the database, uploads directory or account data during an update.**

This release has been tested for upgrade compatibility against disposable copies of representative databases, including a database with legacy inactive chapters and linked tasks.

## What is preserved

- Accounts and password hashes
- Active sessions
- Study tasks and weekly plans
- Chapters and chapter progress
- Revision records
- Test results
- Notes and settings
- Uploaded files and avatars

## Pre-upgrade checklist

1. Read the release notes for the target version.
2. Make a full backup (see [backup-restore.md](backup-restore.md)).
3. Confirm the backup can be read:

   ```bash
   sqlite3 data/neet-planner.db "PRAGMA integrity_check;"
   ```

4. Note your current `PORT`, `HOST`, `DATA_DIR`, `UPLOAD_DIR` and `COOKIE_SECURE` values.

## In-place upgrade

From the repository root:

```bash
# 1. Stop the backend (Ctrl+C or stop your service)

# 2. Back up first
tar -czf neetplanner-pre-upgrade-$(date +%F).tar.gz data uploads

# 3. Update the source
git pull

# 4. Refresh dependencies (both directories)
cd backend && npm ci && cd ..
cd frontend && npm ci && cd ..

# 5. Rebuild the frontend
cd frontend && npm run build && cd ..

# 6. Start with the SAME environment variables as before
cd backend && npm start
```

If you installed from a source archive instead of Git, replace step 3 with extracting the new archive over the existing source while leaving `data/` and `uploads/` untouched.

### If you used the one-command installer

Re-run the installer with the same directory (it asks for confirmation before
refreshing application files and never touches `data/` or `uploads/`):

```bash
bash install.sh --dir ~/neet-planner-release --yes
```

The installer downloads the new release, verifies its checksum, reinstalls
dependencies, rebuilds the frontend and skips first-account creation because a
database already exists.

## Startup migrations

At startup NeetPlanner:

- creates missing tables and columns;
- migrates legacy `revisions.completed` values to the `status` field;
- applies the documented chapter rename map **before** matching chapters, so existing chapter IDs are reused;
- splits the historical Organic Chemistry basics chapter into the current IUPAC / Isomerism / GOC chapters while keeping the original row for the first of those;
- deactivates obsolete legacy syllabus rows (`active = 0`) rather than deleting them;
- accepts the previous `jarvis_neet_session` cookie until it expires.

See [chapter-manifest.md](chapter-manifest.md) for the complete reconciliation.

Migrations are idempotent: running them on an already-current database makes no unwanted changes.

## After the upgrade

1. Sign in and confirm your account works.
2. Check **Chapters** shows 89 active chapters.
3. Check **Today**, **My Week**, **Revision**, **Tests** and **Progress** for your existing data.
4. Open one uploaded resource if you have any.
5. Check Settings → Sessions if you were logged in on multiple devices.

## Rollback

If an upgrade fails:

1. Stop the backend.
2. Restore the pre-upgrade `data/` and `uploads/` directories from your backup.
3. Restore the previous source checkout (`git checkout <old-commit>` or the old archive).
4. Reinstall dependencies and rebuild the frontend.
5. Start the backend again.

Do not roll back by deleting part of the database. Restore the whole `data/` directory.

## Frequently required changes between versions

| Change | Required action |
|---|---|
| New dependency version | `npm ci` in `backend/` and `frontend/` |
| Frontend change | `npm run build` in `frontend/` |
| Schema change | Automatic on next backend start; no manual SQL needed |
| Chapter rename | Automatic and ID-preserving via the startup migration map |

## What is not supported

- Upgrading across an unknown custom schema that was never produced by NeetPlanner.
- Renaming seeded chapters manually and expecting automatic migration to recognize them.
- Deleting the database to “fix” an upgrade problem.
- Migrating accounts with the JSON backup (it excludes credentials by design).
