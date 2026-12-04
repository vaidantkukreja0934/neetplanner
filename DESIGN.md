# Design Context

## Direction

A calm, professional, minimalist self-hosted study planner. Clean spacing, clear hierarchy, compact cards, restrained motion, no decorative gradients, no glassmorphism, no glow, no saturated purple, no emoji icon system, no invented logo. The official NeetPlanner logo is binding.

## Tokens

Central tokens are defined in `frontend/src/style.css`. Core palette:

- `#111111` `--text`, `--button`, `--brand-dark`
- `#2A2A2A` `--line-strong`, `--logo-stroke`
- `#FFFFFF` `--surface`, `--button-text`
- `#F5F5F3` `--bg`, `--dark-surface` (dark mode base is a dark neutral `#111111` with light `#F5F5F3` text; surfaces are dark gray `#191918`/`#222221`; see CSS `[data-theme="dark"]`)
- `#E8E7E2` `--surface-2`, `--line`, `--disabled-bg`
- `#55534E` `--muted`, `--disabled-fg`, `--focus`
- `--danger` `#9C3E36`, `--success` `#3D6B52`, `--warning` `#8A5C24`, `--on-accent` `#111111`

Restrained pastel accents are assigned per subject/activity and kept subtle. Approved accent fills include:

- sage `#E5EFE8` / `#C8DDCE`
- blue `#E6ECF5` / `#CBD9EC`
- peach `#F7E9DC` / `#F0D5C1`
- lavender `#F0EDF6` / `#DCD5EA`
- yellow `#F7F1DC` / `#EDE2B7`

Dark mode adjusts pastels to low-luminance equivalents with light text; verify contrast. No single pastel may become the dominant replacement for neutral surfaces.

## Typography

- System stack: `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. No web font CDN. 
- Clear type scale; headings are shorter than body. No decorative script font. `.script` is retained but styled as restrained medium emphasis. No hidden typography inventions.
- Tabular numbers for numeric data.

## Layout

- Responsive sidebar → mobile tab bar. Content width capped; cards/tables; no horizontal scrolling. 
- Hit targets ≥44px where practical. Focus-visible outline. `:hover`, `:active`, `:disabled`, selected states.
- `prefers-reduced-motion` disables transitions/animations.
- Browser surfaces themed: selection, scrollbar, underline, form controls.

## Theme implementation

- `localStorage neet-planner-theme = system|light|dark`.
- `document.documentElement.dataset.theme = light|dark`; `data-theme-mode`; `style.colorScheme`.
- `theme-init.js` applies before paint. No backend/DB persistence.
- Settings exposes `Appearance` radio group.

## Components

Covered: app shell/login; logo; navigation; dashboard; date bar; hero/progress; tasks; weekly board; chapters; resources; revision; tests; progress; tools/timer; settings; profile; forms/selects; modals; dropdowns; notifications/toast; loading; empty; error; disabled; selected; current; badges; tables; charts/progress. 
Use existing app structure; no unnecessary redesign of backend or data flow.

## Evidence

- `npx impeccable detect --json --changed` result should be clean `[]`. 
- `npm test`, `npm run lint`, `npm run build`, docs checks, security scans and clean-clone tests must actually run. Report real results; do not claim untested browser/macOS/Windows/CI status.
