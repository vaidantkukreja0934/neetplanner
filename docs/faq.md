# Frequently asked questions

Answers for beginners. If your question is not here, open an issue at
[https://github.com/vaidantkukreja0934/neetplanner/issues](https://github.com/vaidantkukreja0934/neetplanner/issues).

---

### Does NeetPlanner need internet?

Only during installation and updates, to download the application and its
dependencies. After that the app runs fully on your own machine; your data stays
local. The only optional network use is loading the Inter web font from Google
Fonts — if you are offline the app falls back to system fonts.

### Does it use AI / Ollama?

No. NeetPlanner has no AI features and no external AI service. Nothing in the
app talks to a cloud service while you study.

### Does it need Docker?

No. NeetPlanner is a normal Node.js application. The documentation gives no
Docker instructions because no Docker image is provided.

### Where is my data stored?

Inside the installation folder:

- Database: `data/neet-planner.db`
- Uploads (resources, test PDFs, avatar): `uploads/`

See [configuration.md](configuration.md) to move these to another location.

### Can multiple people use one installation?

No. NeetPlanner is deliberately a **single-user** application: one account per
installation. Everything in the app belongs to that one user.

### How do I change my password?

Sign in → **Settings → Password** → enter your current password and the new one.
Other sessions are signed out when you change the password.

### What if I forget my password?

There is no password recovery — that is deliberate: no email, no cloud account,
and the password never leaves your machine. Because the app is local and
single-user, you can reset it yourself:

1. Stop the application (`./stop.sh` or Ctrl+C).
2. Delete the account row from the local database:

   ```bash
   sqlite3 data/neet-planner.db "DELETE FROM auth_users;"
   ```

3. Start the app (`./start.sh`), then create a new account:

   ```bash
   cd backend && npm run create-user
   ```

Your study data (chapters, tasks, revisions, tests, notes) is untouched — only
the login is reset. The `sqlite3` command is a small CLI tool; if you do not
have it, you can ask for help in a GitHub issue.

### How do I back up?

Two ways, and you can use both:

- **In-app JSON export:** Settings → Backup → Export. Portable planner data,
  no accounts/uploads.
- **Full backup:** stop the app and copy the `data/` and `uploads/` folders.

See [backup-restore.md](backup-restore.md) for exact steps.

### How do I move to another computer?

1. Make a full backup on the old machine (stop app, copy `data/` + `uploads/`).
2. Install NeetPlanner on the new machine (same version or newer).
3. Stop the new app and copy your `data/` and `uploads/` folders into place.
4. Start the app and sign in with your existing account.

### How do I update?

See [upgrade.md](upgrade.md). Short version: back up first, then either re-run
the installer or `git pull` + `npm ci` + rebuild. Never delete the database
during a routine update.

### How do I uninstall without losing my data?

Just delete the application folder — but remember that `data/` and `uploads/`
live inside it. To keep your data, copy those two folders somewhere safe first,
or move them out and delete only the rest. See the *Uninstalling safely*
section of [installation.md](installation.md).

### Can I add custom chapters?

No UI for it. The chapter list is the official NEET seed (89 chapters), applied
by idempotent startup migrations. Hand-editing chapter names is not supported:
the startup migration matches against documented historical names and may
deactivate rows it does not recognise.

### Why does the syllabus show 89 chapters when the old reference said 87?

One historical Organic Chemistry chapter was split into three (IUPAC Naming,
Isomerism, GOC), adding two chapters; everything else maps one-to-one, with
14 spelling-corrected names. Full detail:
[chapter-manifest.md](chapter-manifest.md).

### Is the "NEET 2027" label a problem?

The app header says NEET 2027 (the exam year the seed targets). The chapter seed
itself is tagged `NEET-2026` internally and is the current syllabus; the label
is cosmetic.

### Does the focus timer save my sessions?

No. The timer is a local tool — completed sessions are not stored.

### Can I write Markdown in notes?

Notes are plain text. Markdown is not rendered.

### Can I host this on a public server?

Yes, but it is a single-user, self-hosted app. If you expose it publicly, put
it behind HTTPS (set `COOKIE_SECURE=true`), a reverse proxy and consider login
throttling and a firewall. See [SECURITY.md](../SECURITY.md) and
[configuration.md](configuration.md).

### How are passwords stored? Is it safe?

Passwords are hashed with `scrypt` (64-byte hash, per-user random salt) and
compared in constant time. Sessions use random tokens stored as SHA-256 hashes,
with HttpOnly, SameSite=Lax cookies. Login is throttled per IP (10 failures per
15 minutes).

### Why is there no registration page?

Because the app is single-user and local, account creation happens on the
machine itself (via `npm run create-user`). No one can register from outside.

### Does the backup include my account?

The in-app JSON export deliberately excludes accounts, password hashes, sessions
and uploaded files. The full directory copy includes everything.

### The installer failed — is my computer broken?

Almost certainly not. The installer prints the reason (missing Node.js, download
failure, checksum mismatch, …). Temporary files are cleaned up automatically.
Fix the reported issue and run it again.

### I installed from the zip/tar.gz — where are the start/stop scripts?

The `start.sh` / `stop.sh` helper scripts are part of the project source and are
included in every release archive at the top level. If you download and extract
a release archive, they are inside the extracted folder. If you cloned from
Git, they are in the repository root.
