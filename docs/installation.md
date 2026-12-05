# Installation

This guide covers every supported way to install NeetPlanner. If you are not a
developer, use the **one-command installer** on Linux or macOS. On Windows, use
the manual steps (a PowerShell installer exists but is experimental).

## Requirements

- **Node.js 22 or newer** with npm 10+ — install from [nodejs.org](https://nodejs.org).
- **Linux or macOS** for the one-command installer.
- **Windows 10/11** for manual installation (PowerShell installer is experimental).
- ~300 MB free disk space.
- Internet access only during installation/update. The app itself runs offline.

Check your versions:

```bash
node --version   # must be v22.x or newer
npm --version    # should be 10.x or newer
```

---

## Option 1 — One-command installer (Linux / macOS)

> The command uses the official v1.0.4 release archive and verifies its
> SHA-256 checksum. Downloading and running a remote script has trust
> implications; prefer review-first.
>
> **Release-candidate note:** v1.0.4 is prepared locally and is not published
> yet. Until its release assets exist, pass `--version v1.0.3` to install the
> current published release, or `--version v1.0.4` once this release is
> published. The prompts described below apply in both cases.

```bash
curl -fsSL https://raw.githubusercontent.com/vaidantkukreja0934/neetplanner/main/install.sh | bash
```

Prefer to review first? Download and run it in two steps:

```bash
curl -fsSLO https://raw.githubusercontent.com/vaidantkukreja0934/neetplanner/main/install.sh
less install.sh
bash install.sh
```

### What the installer does

1. Checks that curl, tar, Node.js 22+ and npm are installed; gives clear
   instructions if something is missing.
2. Downloads the official release archive from GitHub
   (`neet-planner-<version>.tar.gz`).
3. Verifies the archive's SHA-256 checksum against the release checksum manifest.
   If verification cannot be done, the installer stops.
4. Extracts the application into `~/neet-planner-release` (or the directory you
   pass with `--dir`).
5. Installs dependencies (`npm ci`) and builds the frontend.
6. Starts the application briefly, initializes the empty database, and creates
   your **first account**. If an interactive terminal is available, it prompts
   for the username, optional display name, and a hidden password (with
   confirmation), even when the installer itself is piped into Bash.
7. Prints how to start and stop the app and where your data lives.

### Checksum trust model

The installer downloads the release archive and a `checksums.txt` manifest from
the **official NeetPlanner GitHub repository** over HTTPS. It refuses to install
unless it can obtain a checksum for the exact artifact and the downloaded file
matches. A malformed or missing manifest **fails closed**; there is no silent
fallback to an unverified download.

For v1.0.4, the installer fetches the official `checksums.txt` release asset
for `neet-planner-1.0.3.tar.gz`. For historical v1.0.0 only, it carries an
embedded known-good SHA-256 value. A missing or malformed manifest for v1.0.4
aborts. The downloaded archive and expected checksum always refer to the same
version. Downloading and running any remote script still has trust implications:
review-first installation is provided. The checksum verifies integrity, not that
the publisher is trustworthy — trust rests on the official GitHub repository.

The installer rejects archives with absolute paths, `..` components, or symbolic
links, extracts into an empty temporary directory, and only then copies verified
files in. It never extracts directly into your installation directory.

### Interrupted installation and temporary files

On success, failure, or interruption (Ctrl-C / SIGTERM / SIGHUP), the installer
removes its temporary working directory and stops the short-lived setup server.
A failed first-account creation removes only a database file that did not exist
before; it never deletes a pre-existing database, `data/`, `uploads/`, or any
user file. Rerunning is safe.

### Existing installation and duplicate account

If the installation directory is non-empty, the installer asks for confirmation
(or `--yes`). It never removes existing files; application files may be updated,
but `data/`, `uploads/`, and any existing database are preserved. If an account
already exists, first-account creation is skipped; duplicate accounts are not
created.

### Options

| Option | Meaning |
| --- | --- |
| `--dir PATH` | Install to PATH instead of `~/neet-planner-release`. |
| `--version v1.0.4` | Install a specific release version. |
| `--yes` | Skip confirmation prompts (only when you are sure). |
| `--help` | Show usage. |

### Automated installation

For automation, provide the initial account details through environment
variables. The password is read from the environment and sent only to the
existing account-creation command through stdin; it is never placed on the
command line or written to a file by the installer.

```bash
export NEET_USERNAME='student'
export NEET_DISPLAY_NAME='Example Student'
export NEET_PASSWORD='replace-with-a-long-unique-password'
curl -fsSL https://raw.githubusercontent.com/vaidantkukreja0934/neetplanner/main/install.sh | bash
```

Use placeholder values only. The username may contain letters, numbers,
`.`, `_` and `-` (maximum 64 characters). The password must be 6–256
characters. The display name is optional and must be 80 characters or fewer.
If either required variable is missing and no terminal is available, the
installer stops with a clear message before creating a database.

### If the directory already exists

The installer never deletes anything. If the target directory already contains an
installation, it asks for confirmation, then refreshes the application files and
**leaves `data/` and `uploads/` untouched**.

### If a prerequisite is missing

The installer aborts with a clear message, e.g. *"Node.js was not found"*. Install
the missing tool and run the installer again. Nothing is left behind (temporary
files are cleaned up automatically).

---

## Option 2 — Manual installation

This works on Linux, macOS and Windows. Every step is the same across platforms
except the folder conventions (shown for both bash and PowerShell).

### 2.1 Get the source

Download the release archive from
[the releases page](https://github.com/vaidantkukreja0934/neetplanner/releases)
(`neet-planner-1.0.3.tar.gz`, or the `.zip` on Windows) and extract it.

Or, if you want the development version:

```bash
git clone https://github.com/vaidantkukreja0934/neetplanner.git
cd neetplanner
```

### 2.2 Install backend dependencies

```bash
cd backend
npm ci
cd ..
```

### 2.3 Install frontend dependencies and build

```bash
cd frontend
npm ci
npm run build
cd ..
```

> `npm ci` installs exactly the versions recorded in `package-lock.json` — no
> surprises, no version drift.

### 2.4 Create the first account

The database is created automatically the first time the backend starts. Start it
once, then create your account:

```bash
cd backend
npm start
```

In another terminal (while the backend is running):

```bash
cd backend
npm run create-user
```

You will be asked for a username, a display name and a password (minimum 6
characters). The account is stored only in your local database. There is no
public registration page — this is intentional.

> **Windows (PowerShell):** run `npm start` and then `npm run create-user` in the
> same way from the `backend` folder.

### 2.5 Start the app

```bash
# from the project root
cd backend
npm start
```

Then open [http://localhost:3001](http://localhost:3001) and sign in.

To stop it, press `Ctrl+C` in the terminal where it is running.

---

## Option 3 — Experimental PowerShell installer (Windows)

A PowerShell installer is included as `install.ps1` in the repository root. It
mirrors the Linux/macOS installer, but it has **not been verified on a real
Windows machine**, so it is marked experimental. The manual steps above are the
supported Windows path.

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1
```

It accepts `-InstallDir`, `-Version`, `-Yes`, `-UserName` and `-DisplayName`.
For automated installs it also reads `NEET_USERNAME`, `NEET_DISPLAY_NAME` and
`NEET_PASSWORD` from the environment. There is no `-Password` parameter: the
password is collected with a secure hidden prompt or from the environment and
is never passed as a command-line argument.

---

## First launch

1. Open [http://localhost:3001](http://localhost:3001).
2. Sign in with the account you created.
3. You land on the **Today** dashboard. The chapter list is already seeded with
   all 89 NEET chapters.

---

## Starting and stopping the application

If you installed with the installer, two helper scripts are included at the
project root:

| Command | What it does |
| --- | --- |
| `./start.sh` | Starts the backend, waits until it is healthy, prints the URL. |
| `./stop.sh` | Stops the instance started by `./start.sh` (only that instance). |

They honor the same environment variables as the backend (`PORT`, `HOST`,
`DATA_DIR`, `UPLOAD_DIR`), so e.g. `PORT=3002 ./start.sh` works.

If you did not use the installer, use `npm start` (backend folder) and
`Ctrl+C` to stop.

---

## Where your data lives

| What | Location (inside the project folder) |
| --- | --- |
| SQLite database | `data/neet-planner.db` |
| Uploaded resources/PDFs | `uploads/` |
| Server log (launcher only) | `data/neet-planner.log` |
| PID file (launcher only) | `data/neet-planner.pid` |

These paths are relative to the folder you start the backend from. To place them
elsewhere, set `DATA_DIR` and `UPLOAD_DIR` — see [configuration.md](configuration.md).

---

## Updating

See [upgrade.md](upgrade.md). The short version: always back up first; routine
updates never require deleting the database.

---

## Uninstalling safely

NeetPlanner is a normal folder of files. To uninstall:

1. **Back up first** — see [backup-restore.md](backup-restore.md).
2. Stop the app (`./stop.sh` or Ctrl+C).
3. Delete the application folder.

> Your **personal data is not deleted automatically**. The database
> (`data/neet-planner.db`) and uploads (`uploads/`) live inside the application
> folder. If you delete the whole folder, you delete them too. To keep them,
> copy `data/` and `uploads/` somewhere safe before deleting the folder (or move
> only the application files).

### Removing your personal data

If you want to erase everything, delete the whole installation folder. If you
want to keep the app but start fresh, delete only `data/neet-planner.db` and the
contents of `uploads/` (after a backup) — the next start recreates an empty
database.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `node: command not found` | Install Node.js 22+ and reopen your terminal. |
| `npm: command not found` | Use a Node.js distribution that includes npm. |
| Port 3001 is busy | Start with `PORT=3002 ./start.sh` (or `PORT=3002 npm start` in `backend/`). |
| Browser shows unstyled page | Stop the app, then run `npm run build` in `frontend/`, then restart. |
| `npm run create-user` says database missing | Start the backend once first (it creates the DB). |
| `npm run create-user` says an account exists | Only one account is allowed per installation. |
| Docker-related errors | Docker is not used by NeetPlanner; ignore any Docker advice. |
| Installer says checksum mismatch | The download was tampered with or interrupted — re-run the installer. |
| Installer stops during first-account setup | Re-run the same installer command; an existing database, accounts and uploads are preserved. If there is no terminal, set `NEET_USERNAME` and `NEET_PASSWORD` or run interactively. |
| `invalid username` or `password must be at least 6 characters` | Use the validation rules above; no database or uploads were removed. |
| `passwords do not match` | Re-run and enter the same hidden password twice. |
| Permission denied writing files | Choose a directory you can write to (`--dir`); don't use `sudo`. |
| Installer interrupted / cancelled | Re-run; it cleans up temp files and never deletes your `data/` or `uploads/`. |
| Installer says installation cancelled | A non-empty directory needs confirmation; re-run with `--yes` or pick an empty directory. |
| Database initialization failed | Check disk space and write permissions on `data/`; the DB is created automatically. |
| Browser cannot connect | Confirm the app started, use the right URL/port (`http://localhost:3001`), and check the start output. |

More answers: [faq.md](faq.md).
