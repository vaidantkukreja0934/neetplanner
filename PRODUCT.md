# NeetPlanner Product Context

**Status:** working scope for a provisional local **v1.0.2** visual redesign; not published. The package version is **not changed** for this local preview; no version change is published without explicit approval.

## Users and product

- **Name:** NeetPlanner.
- **Audience:** a single person preparing for NEET who wants a private, self-hosted study planner.
- **Product type:** web app; self-hosted; single-user; no cloud account, telemetry, analytics, AI integration or external service requirement at runtime.
- **Primary jobs:** manage 89 NEET chapters; plan today and weekly study; track chapter resources; schedule spaced revision; record assessments; review progress; use study tools; configure profile/security/backup.
- **Data:** local SQLite plus local uploads; no production data may be touched; existing accounts, tasks, chapters, progress, revision, tests, settings and uploads must be preserved.
- **Compatibility:** no backend behavior, database schema, API or migration changes for the visual redesign; safe in-place upgrade from earlier local versions.

## Brand requirements

- **Official logo:** use `assets/branding/neet-planner-logo.svg` unchanged; preserve exact geometry, proportions, colors and shape. Generated icons must derive from it. Use `frontend/public/neet-planner-logo.svg`, `favicon.svg`, PWA icons and app header/login/brand assets consistently.
- **Name:** NeetPlanner; no invented logo or replacement mark.
- **No AI functionality.**

## Appearance

- Full **Light**, **Dark**, and **System** modes.
- Immediate switch; persisted client-side in `localStorage` key `neet-planner-theme`.
- No flash before first paint via `frontend/public/theme-init.js`.
- System mode follows OS `prefers-color-scheme` changes.
- No backend/database changes for theme preference.

## Accessibility and quality

- Keyboard-operable controls, visible focus, semantic labels, accessible names, reduced motion, adequate target sizes.
- Contrast: body ≥4.5:1; large text/UI ≥3:1 in both themes.
- Responsive phone/tablet/desktop; no horizontal overflow.
- Honest states: loading, empty, error, disabled, selected, success.
- Linux install tested primary; macOS/Windows untested or experimental; no claimed unverified support.

## Screenshots

- Actual app screenshots in both modes: `docs/screenshots-v1.0.2/light` and `docs/screenshots-v1.0.2/dark`.
- Sanitized eight-screen set retained at `docs/screenshots`; no personal information.
