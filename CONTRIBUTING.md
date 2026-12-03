# Contributing to NeetPlanner

Thanks for considering a contribution. This project is small on purpose —
please keep changes minimal and reversible.

## Ways to contribute

- Report bugs or security issues (see [SECURITY.md](SECURITY.md) for the
  private reporting process).
- Improve documentation.
- Submit fixes and small features via pull requests.

## Development setup

```bash
git clone <repo-url> neet-planner
cd neet-planner
cd backend && npm ci && cd ..
cd frontend && npm ci && cd ..
```

Create a test user in a scratch database:

```bash
mkdir -p /tmp/np-data
cd backend
DATA_DIR=/tmp/np-data npm start &   # start once to create schema
DATA_DIR=/tmp/np-data npm run create-user
```

Run the backend with `PORT=3001` (default) and the frontend dev server with
`npm run dev`; Vite proxies `/api` to the backend.

## Pull request expectations

- **Keep it small.** One logical change per PR.
- **Run the checks before opening the PR:**

  ```bash
  cd frontend && npm run lint && npm run build
  cd ../backend && npm start   # smoke-test manually
  ```

- **Security-sensitive changes** (auth, uploads, SQL, session handling) must
  come with a note in the PR describing the threat model and how the change
  addresses it.
- **No new dependencies without discussion.** Prefer the standard library.
  If a dependency is truly needed, say why in the PR description.
- **Don't break the single-user privacy posture.** The app is explicitly
  single-user; changes that add roles or multi-tenancy are out of scope unless
  discussed first.
- The repository is maintained by the original author; expect review comments
  and possibly a request to split large PRs.

## Code style

- Prettier-ish, but the codebase is intentionally dense — match the style of
  the file you touch.
- ES modules in `frontend/` (type: module), CommonJS in `backend/`.
- No TypeScript, no build step for the backend.
