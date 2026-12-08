# ADR-0012: Warm/green/violet palette, never red; system font type scale

Status: accepted (2026-12-07); amended 2026-12-08 to add the 0.75 rem tab-label size

## Context
Users should feel each log, and going over goal must never feel like failure (user stories 24, 31, 108). Text must meet WCAG 2.2 AA (`PRODUCT.md`). The app is opened many times a day on phones, so it should start fast.

## Decision
- **Three meaning colors**, each with a ring/graphic shade, a text shade and a pulse tint:
  - Food (warm orange): `#c85a22` graphic, `#b4531a` text, `#ffe3cf` tint.
  - Activity (green): `#25894d` graphic, `#1f7a44` text, `#d3f0dd` tint.
  - Over goal (soft violet): `#7f6fd0` graphic, `#5b4bb0` text, `#e9e5f8` tint.
- **No red anywhere for amounts.** Over goal uses violet. Red is reserved for real errors (a failed save), and even then is not used for calorie numbers.
- **Neutrals are warm**: background `#faf7f2`, surface `#ffffff`, text `#1f1b16`, muted text `#6b6259`, ring track `#efe9df`.
- **Contrast**: every text color is at least 4.5:1 on the background and surface; every graphic shade is at least 3:1 against the ring track (WCAG 1.4.3 and 1.4.11).
- **Type**: the system font stack (`system-ui`), no web font. Numbers use tabular figures so they don't jiggle while counting. Scale: 0.75, 0.875, 1, 1.125, 1.375, 1.75 and 3.5 rem (0.75 is only for tab labels under icons; the display size is for the remaining-calories number).
- **Spacing** on a 4 px grid; tap targets at least 44 px.

## Alternatives considered
- Red/amber/green "traffic light" for over/near/under goal: the standard in calorie apps, and the thing the spec rejects.
- A web font: more personality, but a download on every cold start and a flash of changing text.
- Dark theme first: common in fitness apps, but doubles the contrast checks now. Light only for v1; tokens make a dark theme a later, contained change.

## Consequences
- Food and activity are told apart by color and by sign (−/+), never by color alone.
- Changing a color means re-checking contrast against the values above.
