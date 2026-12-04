# Appearance

NeetPlanner v1.0.2 uses a **permanent Dark-only theme**. There is no Light or
System option and no appearance selector. The choice is intentional for readable
study sessions in low light and is persistent across page refreshes because the
setting is part of the static page, not browser storage.

## Palette

- Backgrounds: `#121212`, `#191918`, `#1a1a1a`, `#222221`
- Borders: `#2e2e2e`, `#343432`, `#3a3a38`
- Primary text: `#f2f2ef`
- Secondary text: `#9a9a95`, `#8f8f89`
- Neutral accent: `#7f94b8`; blue `#7fa8d9`; success `#86b896`; attention `#d9a0a0`
- Focus and selection remain visible in keyboard navigation.

## Branding

The official NeetPlanner SVG mark is used for the logo, favicon and PWA icons.
Icons are generated from the canonical `assets/branding/neet-planner-logo.svg`.
No app redesign is associated with v1.0.2; only colour/theme and icon changes
were applied to the restored original layout.

## Accessibility

- Keyboard `:focus-visible` outlines are preserved.
- `prefers-reduced-motion` disables non-essential motion.
- Small secondary text uses readable contrast in both desktop and mobile
  layouts.
- The application has no theme JavaScript; the dark `data-theme="dark"`
  attribute is rendered statically before any CSS is applied.
