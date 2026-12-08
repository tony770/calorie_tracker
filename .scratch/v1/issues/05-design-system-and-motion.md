# 05: Design system and motion basics

**What to build:** The shared visual and motion building blocks every later ticket uses, shown on a dev-only playground page. This is prefactoring: it is verified on the playground, not through a user flow. See spec: Motion primitives, Optimistic update layer (toast only); user stories 29–33, 36.

**Blocked by:** 01 (Walking skeleton)

**Status:** resolved

- [x] Design tokens: colors (including a warm food pulse, green activity pulse, and soft over-goal color), type scale, spacing
- [x] Components: buttons, +/− steppers, numeric keypad input (never opens the full keyboard), bottom tab bar, undo toast
- [x] Animated number: eased count up/down in under 600 ms; when the target changes mid-animation it retargets from its current value instead of queuing
- [x] Progress ring: fills and pulls back; draws a second soft lap when over goal, with "N over" text and no red
- [x] Floating delta label ("−430" / "+250") that rises into the number
- [x] Color pulse primitive
- [x] All motion respects `prefers-reduced-motion`: instant number changes, static color changes instead of pulses
- [x] Animations never block input or delay state changes
- [x] Playground page demonstrates each primitive, including rapid repeated changes and reduced motion; it is not reachable in production

## Notes

**Styling tool: try Impeccable** (https://impeccable.style, Apache 2.0). It is an agent skill, not a library, so it adds nothing to the Angular build.

- Install at project scope when this ticket starts: `npx impeccable install`.
- Run `/impeccable init` to write `PRODUCT.md`. Keep it short and link to the spec instead of restating it, so the two can't drift apart.
- Build the tokens and components, then run `/impeccable document` to record them in `DESIGN.md`. Later UI tickets follow `DESIGN.md`.
- Use `critique`, `audit` and `polish` as review passes on later UI tickets.
- Leave out the image-mockup workflow and the hooks for now.
- Choose the styling approach ourselves: its examples assume React and Tailwind, and Angular support isn't stated. Record the palette, type scale and motion timing as ADRs.
- This ticket is the trial. If it isn't helping, drop it.

## Comments

**2026-12-08, on resolving.** Built in ten steps (commits 283548d to 2779d00). Notes for later tickets:

- **Unit-based stepper increments are deferred.** The stepper takes a generic `step`; the screens that use it choose it from display units: ticket 07 (weigh-in, fine adjustment) and ticket 11 (±5 lb / ±2.5 kg for sets, user story 56).
- **Motion rules in Playwright are deferred.** The spec's Seam 4 says the end-to-end flows "also check the motion rules" (input usable during animation, rapid logs land on the final number, reduced motion is instant). This ticket covers them with unit tests on `Tween`, `ringLaps` and `Toasts` plus a scripted check of the dev playground; the Playwright checks belong with the first logging flows (tickets 07, 11, 18/19).
- **One toast at a time.** A new toast replaces the old one, and the old one's undo is no longer offered; recorded in DESIGN.md (Undo Toast).
- **Tab bar is built, not wired.** Ticket 06 puts `<app-tab-bar>` and `<app-undo-toast>` in the app shell and adds the routes.
- **Impeccable trial.** Kept for now: `PRODUCT.md`, `DESIGN.md` and its `detect` check were useful (the live check found the ring's number painted under its SVG). Installed for Claude Code only, without hooks, telemetry off. Its package also ships image-mockup tooling (an asset-producer agent and live-browser scripts); it is unused, and left in place because updates would restore it.
- **Not run locally:** the new Playwright test (`e2e/tests/playground.spec.ts`) needs the local Postgres password; CI runs it.
