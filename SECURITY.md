# Security Policy

## Reporting a vulnerability

Please **do not open a public GitHub issue** for security problems. Use GitHub's private vulnerability reporting for this repository (the **Security** tab → **Report a vulnerability**). If private reporting is unavailable, contact the maintainer through a private channel listed on the repository profile. Do not include secrets, passwords or personal data in a public issue.

When reporting, include:

- Which version / commit you tested
- Steps to reproduce
- What impact you observed
- Anything you tried already

We aim to respond within 5 business days. Please allow a 90-day coordinated disclosure window before going public, unless the issue is already being exploited in the wild.

## Supported versions

Only the latest release is supported. Patch releases are cut when a vulnerability is fixed; older versions are not patched.

## Security model

- **Single-user by design.** NeetPlanner is for one person on a private server. It is not a multi-tenant service and must not be exposed to untrusted users.
- **Authentication.** Passwords are hashed with `scrypt` and a per-user random salt. Plaintext passwords are never stored. Session tokens are random; only SHA-256 hashes are stored in the database. Cookies are `HttpOnly` and `SameSite=Lax`.
- **Cookies and HTTPS.** Set `COOKIE_SECURE=true` behind HTTPS, or set it to `false` for local HTTP. When unset, NeetPlanner infers Secure from a TLS-terminating proxy's `X-Forwarded-Proto: https` header.
- **Login throttling.** Ten failed attempts from one IP address cause a 15-minute lockout. The limit is in memory and resets on restart.
- **CSRF hardening.** State-changing requests are rejected when the `Origin` header does not match the request host.
- **Uploads.** Files are validated by extension allowlist before storage and served only to authenticated users. HTML, SVG and JavaScript uploads are not accepted. Uploaded files are never executed by the server.
- **Links.** Stored resource and test links are restricted to `http(s)` or same-origin paths before being rendered.
- **Headers.** Responses include `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`, `Permissions-Policy` and a restrictive Content-Security-Policy.
- **Errors.** Internal errors return a generic JSON message; details are logged server-side only.
- **Data.** The SQLite database is never served over HTTP. Backups and uploads require authentication. Backup JSON excludes accounts and passwords.
- **Scope of trust.** Deploy behind your own reverse proxy with HTTPS if you expose NeetPlanner beyond localhost. Bind `HOST=127.0.0.1` when a proxy terminates TLS.

## Known hardening notes

- There is no self-registration. The first account is created locally with `npm run create-user`; account creation is refused once any account exists.
- Password change invalidates all other sessions; users can review and revoke active sessions in Settings.
- The application does not load `.env` automatically. Export variables in the process environment or configure your service manager.
- NeetPlanner has no rate limit on authenticated API writes beyond the login throttle; keep it on a private network.
- The installer verifies the release archive's SHA-256 against a trusted manifest before extracting. Download `install.sh` only from the official repository URL printed in the README.

## Security-relevant areas

Auth, sessions, password change, avatar upload, resource/test uploads, `/uploads` static serving, backup import, URL sanitization and static response headers. Changes to these areas receive extra review.
