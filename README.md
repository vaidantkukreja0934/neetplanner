<p align="center">
  <img src="assets/branding/neet-planner-logo.svg" alt="NeetPlanner logo" width="140" height="140">
</p>

<h1 align="center">NeetPlanner</h1>

<p align="center">
  <strong>A self-hosted NEET study planner for managing chapters, weekly schedules, revision, assessments and study progress.</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license"></a>
  <a href="#installation"><img src="https://img.shields.io/badge/one-command%20installer-blue" alt="One-command installer (v1.0.4)"></a>
  <a href="https://github.com/vaidantkukreja0934/neetplanner/releases/tag/v1.0.4"><img src="https://img.shields.io/badge/version-v1.0.4-blue" alt="Version v1.0.4"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/stack-Node.js%20%2B%20React%20%2B%20SQLite-blue" alt="Stack"></a>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="#data-storage-and-privacy">Privacy</a> ·
  <a href="#backup-and-restore">Backup</a> ·
  <a href="#updating">Updating</a> ·
  <a href="#contributing">Contributing</a> ·
  <a href="#license">License</a>
</p>

---

## What is NeetPlanner?

**NeetPlanner** is a private, self-hosted study planner built for students preparing
for the NEET (National Eligibility cum Entrance Test).

It keeps every part of your preparation in one place:

- The complete NEET syllabus as an organised chapter list (89 chapters across Physics,
  Chemistry and Biology).
- A **Today** dashboard that shows what you should do each day.
- A **Weekly planner** for planning chapters and study targets across the week.
- **Spaced revision** so topics come back for review before you forget them.
- **Mock-test tracking** with per-subject scores and analysis.
- Progress tracking, streaks and focus tools to keep you consistent.

It is a **single-user application**: one person per installation. Everything runs on
your own computer (or your own server), and your study data never leaves your
machine—there is no cloud account, no telemetry, and no third-party server.

> **Who is this for?** A NEET aspirant who wants a clean, private study planner
> without creating an account on someone else's website.

---

## Features

| Feature | Description |
| --- | --- |
| 📅 **Today dashboard** | See today's tasks, revision queue, reminders and study stats at a glance. |
| 📆 **Weekly planner** | Plan study targets per day, per chapter, for the whole week. |
| 📚 **Chapter management** | The official NEET syllabus (89 chapters) with per-chapter progress. |
| 🔗 **Chapter resources** | Store links, PDFs, videos, notes and lectures per chapter. |
| 🔁 **Spaced revision** | Schedule reviews that come back at growing intervals. |
| 📝 **Mock-test tracking** | Record test scores, per-subject marks and analysis. |
| 📈 **Progress & streaks** | See completion, consistent-days streaks and 30-day activity. |
| ⏱ **Focus timer & tools** | A built-in focus timer, countdown, calculator and quick notes. |
| 🗒 **Notes** | Plain-text notes (per chapter or free-form). |
| 💾 **Backup & restore** | Export your planner data to JSON or back up the whole data folder. |
| 🌙 **Permanent Dark-only theme** | Accessible dark palette and official NeetPlanner icon on every page. |

Everything you see is really implemented—no placeholders, no "coming soon".

---

## Screenshots

| | |
|:---:|:---:|
| **Today dashboard** | **Weekly planner** |
| ![Today dashboard](docs/screenshots/today-dashboard.jpg) | ![Weekly planner](docs/screenshots/weekly-planner.jpg) |
| **Chapters** | **Revision** |
| ![Chapters](docs/screenshots/chapters.jpg) | ![Revision](docs/screenshots/revision.jpg) |
| **Tests** | **Progress** |
| ![Tests](docs/screenshots/tests.jpg) | ![Progress](docs/screenshots/progress.jpg) |
| **Study tools** | **Settings** |
| ![Study tools](docs/screenshots/study-tools.jpg) | ![Settings](docs/screenshots/settings.jpg) |

> Screenshots show a demo account with sample layout; they are sanitized and contain
> no personal information.

---

## Requirements

- **Node.js 22 or newer** (with npm 10+), from [nodejs.org](https://nodejs.org).
- A 64-bit Linux or macOS computer. Windows is supported through a manual
  installation (and an experimental PowerShell installer).
- ~300 MB of free disk space for dependencies plus your study data.
- Internet access is needed **only** during installation and update to download
  the application and its dependencies. The app itself runs fully offline.

## Installation

### Option 1 — One-command installer (Linux / macOS)

> The installer uses the official v1.0.4 release archive and verifies its
> SHA-256 checksum against the published release checksum manifest. Downloading
> and running a remote script has trust implications; the review-first form
> below is recommended. The normal command below installs the current published
> release (v1.0.4) without specifying a version.

```bash
curl -fsSL https://raw.githubusercontent.com/vaidantkukreja0934/neetplanner/main/install.sh | bash
```

If you prefer to inspect the script before running it:

```bash
curl -fsSLO https://raw.githubusercontent.com/vaidantkukreja0934/neetplanner/main/install.sh
less install.sh
bash install.sh
```

The installer will:

1. Check that Node.js 22+ and the needed tools are present.
2. Download the official release archive from GitHub.
3. Verify its SHA-256 checksum against the release checksum manifest.
4. Install the app into `~/neet-planner-release` (change with `--dir`).
5. Install dependencies, build the frontend, and create your first account. In a
   terminal, it prompts for the username, optional display name and a hidden
   password even when the installer is piped into Bash. For automation, set
   `NEET_USERNAME`, `NEET_PASSWORD` and optionally `NEET_DISPLAY_NAME`.

Your data (`data/` and `uploads/`) is *never* touched or deleted by the installer.
A rerun with an existing account skips account creation; interrupted installs can
be retried safely.

### Option 2 — Manual installation

Full step-by-step instructions for Linux, macOS and Windows are in
**[docs/installation.md](docs/installation.md)**.

### First launch

```bash
cd ~/neet-planner-release
./start.sh
```

Then open [http://localhost:3001](http://localhost:3001) and sign in with the
account you created during installation.

Accounts are created locally with `npm run create-user`; there is no public
registration page. Your username and password never leave your computer.

---

## Data storage and privacy

- **Database:** SQLite file at `data/neet-planner.db` inside the install directory.
- **Uploads:** chapter resources and test PDFs go into `uploads/`.
- Your study data never leaves your machine unless **you** export or back it up.
- The app has no telemetry, no analytics, and no external service calls at runtime.
  No external font CDN is required; optional web fonts fall back to system fonts.
- Passwords are stored using `scrypt` with a per-user salt. Session cookies are
  HttpOnly, SameSite=Lax, and can be marked Secure when serving over HTTPS.

See **[docs/configuration.md](docs/configuration.md)** for environment options and
**[SECURITY.md](SECURITY.md)** for the security model.

## Backup and restore

- **Quick backup (study data):** in the app, *Settings → Backup* → *Export JSON*.
  This exports your planner data (chapters progress, tasks, revisions, tests,
  notes, settings). Accounts and uploaded files are not included.
- **Full backup (everything):** stop the app, then copy the whole `data/` and
  `uploads/` folders somewhere safe.
- **Restore:** in the app, *Settings → Backup* → *Import JSON* to restore planner
  data. To restore a full backup, stop the app and copy the folders back.

Full details: **[docs/backup-restore.md](docs/backup-restore.md)**.

## Updating

Routine updates never require deleting your database.

- **If you installed with the installer:** run the same installer command again
  (`bash install.sh --dir ~/neet-planner-release --yes`)—it refreshes application
  files and leaves `data/` and `uploads/` untouched.
- **If you installed from git:** see **[docs/upgrade.md](docs/upgrade.md)**.

Always make a backup before updating. Details: **[docs/upgrade.md](docs/upgrade.md)**.

---

## Documentation

| Guide | What it covers |
| --- | --- |
| [Installation](docs/installation.md) | One-command and manual install, first account, start/stop, uninstall. |
| [Configuration](docs/configuration.md) | Environment variables, data locations, HTTPS, running as a service. |
| [Appearance](docs/appearance.md) | Permanent Dark-only theme, palette and accessibility. |
| [Backup & restore](docs/backup-restore.md) | JSON export vs full backup, restore, verification. |
| [Updating](docs/upgrade.md) | Safe in-place updates, rollback, never losing data. |
| [FAQ](docs/faq.md) | Answers to common beginner questions. |
| [Chapter manifest](docs/chapter-manifest.md) | The 89-chapter syllabus and its reconciliation with the historical 87. |
| [Release notes](docs/release-notes.md) | What is in v1.0.4. |
| [Release verification](docs/release-verification.md) | How the release was verified. |

## Troubleshooting

- **`node: command not found`** — install Node.js 22+ and reopen your terminal.
- **Port 3001 already in use** — set a different port, e.g. `PORT=3002 ./start.sh`.
- **I forgot my password** — see [the FAQ](docs/faq.md#what-if-i-forget-my-password).
- **The app loads but looks unstyled** — make sure you ran `npm run build` in the
  frontend folder (the installer does this for you).

More: **[docs/faq.md](docs/faq.md)**.

## Known limitations

- Single-user: one account per installation. (This is by design for privacy.)
- No custom-chapter UI: the chapter list is the official NEET seed; editing it by
  hand is not supported and may be overwritten by startup migration.
- Notes are plain text (not Markdown).
- The focus timer is not persisted between sessions.
- Docker images are not provided; installation is native Node.js.

---

## Contributing

Contributions are welcome. Please read **[CONTRIBUTING.md](CONTRIBUTING.md)** before
opening an issue or pull request. All releases are published only after explicit approval.
Default installer and release references are **v1.0.4**.

## Security reporting

If you find a security issue, please report it privately—see
**[SECURITY.md](SECURITY.md)** for how.

---

## License

NeetPlanner is released under the **MIT License**. See [LICENSE](LICENSE).

---

<p align="center"><sub>Built with ❤️ for NEET aspirants. Self-hosted, private, yours.</sub></p>
