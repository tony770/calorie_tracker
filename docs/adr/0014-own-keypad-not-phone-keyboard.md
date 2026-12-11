# ADR-0014: Our own number keypad, never the phone's keyboard

Status: accepted (2026-12-10; recorded after the keypad shipped in ticket 05)

## Context
Most logging is typing a number: a weight, reps, a calorie count. It often happens mid-set in the gym, one-handed, between other taps (user story 55). A native `<input>` brings up the phone's keyboard, which covers half the screen and pushes the layout around. Even with `inputmode="decimal"` it looks different on each OS and locale: some pads have no decimal point, some use `,`, some offer `-` or `e`. It also has to be dismissed before the next tap.

## Decision
- Numbers are entered with +/− steppers or an on-screen keypad component (`frontend/src/app/ui/keypad.ts`). Neither contains an `<input>`, so the phone's keyboard never opens.
- The keypad sits in the page layout (Card White keys, 52px tall, DESIGN.md), so nothing moves when it appears.
- Input rules (maximum decimals, maximum value, one decimal point, no leading zeros, "." starting as "0.") are enforced as each key is pressed: a key that would break them does nothing. They live in a pure function (`keypad-entry.ts`), unit-tested on its own.
- Accessibility is our job: the display is an `<output aria-live="polite">` named by its label, the keys are real `<button>`s, and ⌫ is labelled "Backspace".

## Alternatives considered
- `<input inputmode="decimal">`: no code to maintain, and the browser handles accessibility, autofill and paste. Rejected for the covered screen, layout jumps, and keypads that differ by device and locale.
- `<input type="number">`: the same problems, plus scroll-wheel changes and accepting `e`.

## Consequences
- The same keypad and the same rules appear on every phone; invalid entries can't be typed, so they never need validating after the fact.
- More code to own: the component, its entry rules and their tests.
- A physical keyboard and paste don't work on desktop. That's acceptable for a mobile-first app; key listeners can be added if it matters.
