# ADR-0011: Plain CSS with design tokens, no CSS framework

Status: accepted (2026-12-07); amended 2026-12-08 to allow one-component sizes as literals

## Context
Every screen after ticket 05 shares one set of colors, text sizes, spacing and components. The hard part of this app's UI is motion (a rolling number, a ring, pulses), which runs in TypeScript, not layout. Angular already scopes each component's CSS to that component.

## Decision
- Design tokens are CSS custom properties (`--color-food`, `--text-display`, `--space-4`, …) defined once in `frontend/src/styles.css`. Component CSS uses tokens for every color, font size and weight, spacing step, radius, and any size used by more than one component (`--tap-large`, `--icon-size`, `--content-max`).
- A size that belongs to one component only (the keypad's width, the toast's maximum width, the ring's diameter) may stay as a literal in that component's CSS. When a second component needs it, it becomes a token.
- Each component keeps its own CSS file, scoped by Angular. Global CSS holds only tokens and base element styles.
- Motion timing is not a CSS token: it lives in TypeScript next to the code that animates (ADR-0013).

## Alternatives considered
- Tailwind: fast layout and a ready-made scale, but adds a build plugin and a class vocabulary to learn, and helps little with JS-driven motion. Its main win, no style leakage, Angular already gives us.
- Angular Material: a full component kit, but its look is Google's, and overriding it to match a custom design takes more work than building the few components we need.

## Consequences
- A new color, font size, spacing step or shared size is added to `styles.css` first, then used by name.
- No CSS dependency to upgrade or configure.
- `DESIGN.md` (written by Impeccable) describes the tokens for future UI work; `styles.css` is the source of truth if they ever disagree.
