# ADR-0013: Motion timing, retargeting and reduced motion

Status: accepted (2026-12-07)

## Context
Motion should make each log feel rewarding without slowing anyone down (user stories 29–33, 36). People log several things quickly, and some turn on reduced motion in their phone settings.

## Decision
- **Durations**: the number and the ring animate over 500 ms (the spec's limit is 600 ms). The floating delta label lasts 600 ms, a color pulse 450 ms, the toast slides in over 200 ms.
- **Easing**: ease-out cubic (fast start, gentle stop) for everything, so the number, ring and label move as one.
- **Retargeting**: when a value changes mid-animation, the new animation starts from the value currently on screen and runs a fresh 500 ms to the new target. Animations never queue.
- **State first, motion second**: the real value updates immediately. Animation only changes what is drawn; nothing waits for an animation to finish, and animated elements never block taps (`pointer-events: none` on decorations).
- **One source of timing**: durations and easing live in TypeScript (`frontend/src/app/motion/`), because the motion is driven from TypeScript (Web Animations API and `requestAnimationFrame`, ADR-0001).
- **Reduced motion**: one `Motion` service reads `prefers-reduced-motion`. When it is on, numbers and the ring jump straight to their value, the delta label doesn't appear, and a pulse becomes a plain color change held briefly with no fade. The service can be overridden, for tests and the playground.

## Alternatives considered
- Queuing animations so each log plays in full: feels laggy when logging quickly.
- CSS transitions with durations in CSS variables: can't retarget a number's text, and reduced motion would be split between CSS media queries and TypeScript.
- An animation library (GSAP, Motion One): more than the four primitives need.

## Consequences
- Tests drive animations with a fake clock and a fake reduced-motion setting.
- Visual polish of motion is checked by eye on the dev-only playground page, not by automated tests.
