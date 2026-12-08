# ADR-0011: Plain CSS with design tokens, no CSS framework

Status: accepted (2026-12-07)

## Context
Every screen after ticket 05 shares one set of colors, text sizes, spacing and components. The hard part of this app's UI is motion (a rolling number, a ring, pulses), which runs in TypeScript, not layout. Angular already scopes each component's CSS to that component.

## Decision
- Design tokens are CSS custom properties (`--color-food`, `--text-display`, `--space-4`, …) defined once in `frontend/src/styles.css`. Component CSS uses tokens, never raw color or size values.
- Each component keeps its own CSS file, scoped by Angular. Global CSS holds only tokens and base element styles.
- Motion timing is not a CSS token: it lives in TypeScript next to the code that animates (ADR-0013).

## Alternatives considered
- Tailwind: fast layout and a ready-made scale, but adds a build plugin and a class vocabulary to learn, and helps little with JS-driven motion. Its main win, no style leakage, Angular already gives us.
- Angular Material: a full component kit, but its look is Google's, and overriding it to match a custom design takes more work than building the few components we need.

## Consequences
- A new color or size is added to `styles.css` first, then used by name.
- No CSS dependency to upgrade or configure.
- `DESIGN.md` (written by Impeccable) describes the tokens for future UI work; `styles.css` is the source of truth if they ever disagree.
