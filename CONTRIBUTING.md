# Contributing to NeetPlanner

Thanks for considering a contribution. This project is small on purpose — please keep changes minimal and reversible.

## Ways to contribute

- Report bugs or security issues (see [SECURITY.md](SECURITY.md) for the private reporting process).
- Improve documentation.
- Submit fixes and small features via pull requests.

## Development setup

```bash
git clone https://github.com/vaidantkukreja0934/neetplanner.git neet-planner
cd neet-planner
cd backend && npm ci && cd ..
cd frontend && npm ci && cd ..
```

Create a scratch database and first account:

```bash
mkdir -p /tmp/np-data /tmp/np-uploads
cd backend
DATA_DIR=/tmp/np-data UPLOAD_DIR=/tmp/np-uploads npm start &
DATA_DIR=/tmp/np-data UPLOAD_DIR=/tmp/np-uploads npm run create-user
```

The backend on `PORT=3001` (default) serves `frontend/dist`. For hot reload, run `npm run dev` in `frontend/` in a second terminal; Vite proxies `/api` to the backend.

## Checks to run before opening a pull request

```bash
cd frontend && npm test && npm run lint && npm run build
cd ../backend && npm test
cd ..

# Documentation: links, images, screenshots, anchors, no placeholders/private data
node tests/check-docs.js

# Shell scripts
shellcheck -S warning install.sh start.sh stop.sh tests/installer.sh

# Installer behavior (isolated temp dirs; no production data)
bash tests/installer.sh

# Style
git diff --check
```

Both test suites use temporary directories and a random local port. They do not touch a production database or uploads directory. To check dependency and secret hygiene:

```bash
cd backend && npm audit
cd ../frontend && npm audit
gitleaks detect --no-git --source ..
gitleaks detect --source .. --log-opts '--all'
```

## Pull request expectations

- **Keep it small.** One logical change per PR.
- **Describe the user-visible effect.** If you change behavior, say what a user will see differently.
- **Security-sensitive changes** (auth, uploads, SQL, session handling, backup import) must include a note describing the threat model and how the change addresses it.
- **No new dependencies without discussion.** Prefer the standard library. If a dependency is truly needed, say why in the PR description.
- **Do not break the single-user privacy posture.** Roles and multi-tenancy are out of scope unless discussed first.
- **Do not add AI/Ollama integration.** NeetPlanner deliberately operates without an external AI service.
- **Do not add personal data or real screenshots.** Use the sanitized demo identity in documentation assets.
- **Installer and scripts** must pass ShellCheck (`shellcheck install.sh start.sh stop.sh`) and keep the documented behaviors (checksum verification, never deleting `data/`/`uploads/`, safe to rerun). Windows PowerShell changes are marked experimental until verified on Windows.

## Code style

- The codebase is intentionally dense; match the style of the file you touch.
- `frontend/` uses ES modules (`"type": "module"`); `backend/` uses CommonJS.
- No TypeScript and no backend build step.
- Prefer existing helpers over new abstractions.

## Releases

Release commits are prepared locally. Publishing — creating the public repository, pushing commits/tags, changing visibility and creating a GitHub release — requires explicit approval from the project owner.
