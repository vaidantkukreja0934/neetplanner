# Security Policy

## Reporting a vulnerability

Please **do not open a public GitHub issue** for security problems. Instead,
email the maintainer directly (address listed in the repository profile) or
use GitHub's private vulnerability reporting (if enabled on the repository).

When reporting, include:

- Which version / commit you tested
- Steps to reproduce
- What impact you observed
- Anything you tried already

We aim to respond within 5 business days. Please allow a 90-day coordinated
disclosure window before going public, unless the issue is already being
exploited in the wild.

## Supported versions

Only the latest release is supported. Patch releases are cut when a
vulnerability is fixed; older versions are not patched.

## Security model

- **Single-user by design.** The app is for one user or a family on a private
  server. It is not a multi-tenant service and must not be exposed to
  untrusted users.
- **Authentication.** scrypt password hashing with a per-user salt; session
  tokens are stored only as SHA-256 hashes; HttpOnly + SameSite=Lax cookies;
  in-memory login throttling (10 per IP per 15 minutes).
- **Uploads.** Files are validated by extension allowlist before storage and
  served only to authenticated users. Never store or serve executable content
  (HTML/SVG/JS) — this is enforced by the backend allowlist.
- **Data.** Uploads and study data are private to logged-in users. The SQLite
  database is never exposed over HTTP directly; backup endpoints require
  authentication.
- **Scope of trust.** Deploy behind your own reverse proxy with HTTPS if you
  expose it beyond localhost. Secrets and data live on your own machine.

## Known hardening notes

- The chat feature calls a local Ollama server. Do not point it at an
  untrusted endpoint.
- `PORT`/`HOST` are configuration knobs — bind `HOST=127.0.0.1` unless a
  reverse proxy needs otherwise.

## Security-relevant areas

Auth, sessions, password change, avatar upload, resource/test uploads,
`/uploads` static serving, backup import, and the chat proxy. Changes to
these areas receive extra review.
