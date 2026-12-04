# NeetPlanner v1.0.0 release notes

**Release date:** 4 December 2026

This is the first public release of NeetPlanner: a self-hosted, single-user NEET study planner. It runs on your own machine with a local SQLite database and local file uploads. It does not use Ollama, an external AI service or a cloud account.

## Highlights

- **Complete NEET chapter set** — 89 active chapters: 31 Physics, 10 Physical Chemistry, 6 Inorganic Chemistry, 10 Organic Chemistry, 17 Botany and 15 Zoology.
- **Flexible weekly planning** — choose any date range, add tasks, and distribute weekly targets across the days you actually plan to study.
- **Chapter resources** — attach links, PDFs, images, video, audio and documents to chapters.
- **Spaced revision** — schedule revisions at 2, 7, 21 or 45 days, or a custom interval, and track pending, done and skipped items.
- **Mock tests** — record scores, attempts and subject-wise analysis, with optional PDF attachments.
- **Progress tracking** — subject and chapter completion, average score, current and best streaks, and 7/30-day activity.
- **Study tools** — focus timer, countdown, calculator, quick notes and revision shortcuts.
- **Backup and restore** — export and import planner data as JSON, with URL and path sanitisation on import.

## Chapter data

The historical 87-chapter reference becomes the current 89-chapter set through one documented change:

- One historical Organic Chemistry chapter, `Organic Chemistry: Some Basic principles and Techniques`, is represented in the current seed as three chapters: IUPAC Naming, Isomerism and GOC. That is one row becoming three, a net gain of two.
- Fourteen other chapters were renamed for spelling or grammar only.
- No other chapter was added, removed, merged or replaced.
- 49 older legacy chapter records are retained as inactive (`active = 0`) instead of being deleted, so existing links are not destroyed.

See [chapter-manifest.md](chapter-manifest.md) for the full chapter-by-chapter comparison.

## Security

- Passwords are hashed with `scrypt` and a per-user random salt.
- Session tokens are random; only SHA-256 hashes are stored in the database.
- Session cookies are `HttpOnly` and `SameSite=Lax`. Set `COOKIE_SECURE=true` behind HTTPS; on local HTTP it can remain off.
- Failed logins are throttled per IP address: ten failures cause a 15-minute lockout.
- State-changing requests are rejected when the `Origin` header does not match the request host.
- Uploads are restricted by extension allowlist and served only to authenticated users.
- Resource and test links are restricted to `http(s)` or same-origin paths.
- Responses include a restrictive Content-Security-Policy and other security headers.
- Internal errors return a generic message; details stay in server logs.
- Backup files exclude accounts, password hashes and session tokens.

## Upgrade notes

- Upgrading from an earlier NeetPlanner database is automatic on startup.
- Existing chapters are renamed in place where a spelling correction applies, so chapter IDs, progress, tasks and resources stay linked.
- The organic split is handled by the chapter seed; legacy records are deactivated, not deleted.
- **Back up the database and uploads directory before upgrading.** See [backup-restore.md](backup-restore.md) and [upgrade.md](upgrade.md).
- A routine update does not require deleting the database or reinstalling from scratch.

## Verification

The release was checked locally with disposable data:

- Backend automated tests: 12/12 passed.
- Frontend automated tests: 4/4 passed.
- Frontend lint: 0 errors (35 existing warnings).
- Production frontend build: successful.
- `npm audit`: 0 vulnerabilities in backend and frontend.
- Gitleaks: no findings in the working tree or Git history.
- Semgrep `p/ci` and `p/security-audit`: clean.
- Fresh-clone installation, first-account creation, chapter initialisation, uploads and backup/restore were exercised separately from the test suite.

These checks reduce risk; they do not prove the absence of every bug or security issue.

## Known limitations

- **Single user by design.** There is no registration, roles or multi-tenancy.
- **No password reset.** The first account is created locally with `npm run create-user`; recovery is a manual database operation.
- **Backups do not include accounts or uploaded files.** Export planner JSON with the in-app backup, and copy the database and uploads directory separately.
- **No Docker image.** The tested deployment method is a Node.js process behind a reverse proxy.
- **No custom-chapter UI.** Seeded chapters are managed by startup migrations; do not rename them manually.
- **The focus timer is not persisted.** It runs in the browser and resets on reload.
- **Notes are plain text**, not Markdown.
- **Login throttling is in memory** and resets when the backend restarts.
- **No multi-device sync.** The app is intended for one person on a private server.

## License

This project is released under the [MIT License](https://opensource.org/license/mit).

## Checksums

Release artifact checksums are published in [`release/checksums.txt`](../release/checksums.txt) and verified by the installer before extraction:

- `neet-planner-1.0.0.tar.gz` → `bda2fc42c8f33989856f6461aebeb47d4c284f2b5de36ebc9df5f26ecce769dd`
- `neet-planner-1.0.0.zip` → `3066b56b3df3eb2db25698cf5ed6450aeb2eb8f18373eca20e9b65b54ae514d1`

Verify them before deploying:
