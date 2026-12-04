# Frequently asked questions

## Is NeetPlanner private?

Yes. It stores data in a local SQLite database and local uploads directory. It has no cloud service and no required external API. Only authenticated requests can reach study data or uploaded files.

## Does it need Ollama or AI?

No. All Ollama/local AI chat code was removed before v1.0.0. NeetPlanner operates fully without any AI service, and no AI functionality should be added.

## How many accounts can I create?

One. NeetPlanner is a single-user planner. The first account is created locally with `npm run create-user`; there is no public registration page.

## How do I reset a forgotten password?

There is no email-based reset. Use a fresh installation and restore planner data from a JSON backup, or restore a full backup that contains the account. Password change is available in Settings when signed in.

## Can I add my own chapters?

Not through the UI in v1.0.0. The chapter list is maintained in the source seed and applied by startup migrations. If you need a different syllabus, maintain a fork of the seed. Do not rename seeded chapters manually: migration matches known historical names to preserve links.

## Why does the app say NEET 2027 but the syllabus tag says NEET-2026?

The user interface is branded for the NEET 2027 preparation cycle, while the shipped chapter seed carries the `NEET-2026` syllabus version string used by the historical database. This is a labeling detail, not a different chapter set.

## Why are there 89 chapters when older data had 87?

The single historical Organic Chemistry basics chapter became three current chapters: IUPAC Naming, Isomerism and GOC. That is one row becoming three, a net +2. See [chapter-manifest.md](chapter-manifest.md) for the full comparison.

## What happened to old syllabus chapters?

They are deactivated (`active = 0`), not deleted. This keeps old task and resource links valid while showing only the current syllabus in the UI.

## Does the focus timer save completed sessions?

No. The focus timer, break timer and countdown are local to the browser tab and are not persisted. They are study aids, not progress records.

## Are notes Markdown?

No. Notes are plain text. They are stored with the rest of your planner data and included in backups.

## Can I host it on the public internet?

It is not designed for untrusted public access. If you expose it beyond localhost, use HTTPS, bind `HOST=127.0.0.1` behind a reverse proxy, set `COOKIE_SECURE=true`, restrict access to yourself (for example with your proxy or VPN), and keep the machine patched.

## Why did my cookie stop working after enabling HTTPS?

Set `COOKIE_SECURE=true`, or make sure the TLS-terminating proxy sends `X-Forwarded-Proto: https`. Restart the backend after changing the environment.

## What files must I back up?

Both `data/` (database) and `uploads/` (files). The in-app JSON export does not include accounts or uploads. See [backup-restore.md](backup-restore.md).

## Can I move NeetPlanner to another machine?

Yes. Install NeetPlanner on the new machine, then restore a full `data/` and `uploads/` backup before starting it. Use the same environment variables. Do not create a second account first if you want to preserve the original account.

## Does a normal update delete data?

No. Startup migrations are in-place and ID-preserving. Never delete `data/` or `uploads/` during an update. See [upgrade.md](upgrade.md).

## Is Docker supported?

No Docker image or Compose file is provided or tested in v1.0.0. Install from source as described in [installation.md](installation.md).

## Where do I report a bug or security issue?

Use the repository issue tracker for bugs and the private vulnerability reporting flow in [SECURITY.md](../SECURITY.md) for security issues. Do not post secrets or personal data publicly.
