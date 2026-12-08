---
name: Calorie Tracker
description: A warm, fast logbook for food, lifts and weight, where every log gets a small, pleasing answer.
colors:
  warm-paper: "#faf7f2"
  card-white: "#ffffff"
  sunken-paper: "#f3eee6"
  hairline: "#e3ddd3"
  ink: "#1f1b16"
  ink-pressed: "#3d362e"
  muted-ink: "#6b6259"
  ring-track: "#efe9df"
  ember: "#c85a22"
  ember-text: "#b4531a"
  ember-tint: "#ffe3cf"
  sprout: "#25894d"
  sprout-text: "#1f7a44"
  sprout-tint: "#d3f0dd"
  dusk-violet: "#7f6fd0"
  dusk-violet-text: "#5b4bb0"
  dusk-violet-tint: "#e9e5f8"
  error-brick: "#a8321f"
typography:
  display:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  headline:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  sm: "8px"
  md: "14px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "24px"
  "6": "32px"
  "7": "48px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
    height: "44px"
  button-primary-active:
    backgroundColor: "{colors.ink-pressed}"
  button-secondary:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
    height: "44px"
  button-secondary-active:
    backgroundColor: "{colors.sunken-paper}"
  button-quiet:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
    height: "44px"
  button-large:
    rounded: "{rounded.md}"
    padding: "12px 24px"
    height: "56px"
  keypad-key:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    height: "52px"
  keypad-display:
    backgroundColor: "{colors.sunken-paper}"
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
    rounded: "{rounded.md}"
    padding: "12px"
  tab-bar:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.muted-ink}"
    height: "56px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.md}"
    padding: "4px 4px 4px 16px"
---

# Design System: Calorie Tracker

The values here are copied from [`frontend/src/styles.css`](frontend/src/styles.css), which is the source of truth if the two ever disagree (ADR-0011). Product context is in [PRODUCT.md](PRODUCT.md); the decisions behind the palette, type and motion are ADR-0011 to ADR-0013 in [docs/adr/](docs/adr/).

## Overview

**Creative North Star: "The Warm Logbook"**

A calm, paper-warm notebook that answers every entry with a small, pleasing response. The page is quiet: warm off-white paper, white cards, near-black ink, one system font. Color is kept for meaning, so when it appears it says something: ember orange when food goes in, sprout green when activity earns calories back, dusk violet when the day runs over goal. Nothing is ever red because of an amount.

The logbook is used between sets and at meals, one-handed, many times a day, so it is dense where it counts (one big number, one ring) and generous everywhere a thumb lands. Controls are tactile and punchy: bold labels, pill shapes, a firm squeeze when pressed. Motion is the answer to a log, never a gate in front of the next one: the number counts, the ring fills, a "−430" floats up, the card glows, and all of it can be interrupted by the next tap.

**Key Characteristics:**
- Warm neutral paper and ink; color only carries meaning (food, activity, over goal).
- One large tabular number per screen, with a ring that draws the same value.
- Thumb-first: every control at least 44 px; big actions 56 px tall.
- Flat tonal layers; only floating things cast a shadow.
- Motion confirms each log in 600 ms or less and never blocks input; reduced motion gets instant, static equivalents.

## Colors

Warm, low-saturation neutrals with three meaning colors, each in a graphic, a text and a tint shade.

### Primary
- **Ink** (`ink`): text, the primary button and the toast. The pressed primary button darkens to **Pressed Ink** (`ink-pressed`).

### Secondary
- **Ember** (`ember`): food. The ring's first lap, because the ring fills as food is eaten. **Ember Text** (`ember-text`) for "−430" labels; **Ember Tint** (`ember-tint`) for the food pulse.

### Tertiary
- **Sprout** (`sprout`): activity and calories burned. **Sprout Text** (`sprout-text`) for "+250" labels; **Sprout Tint** (`sprout-tint`) for the activity pulse.
- **Dusk Violet** (`dusk-violet`): over goal. The ring's second lap. **Dusk Violet Text** (`dusk-violet-text`) for "N over"; also the keyboard focus ring.

### Neutral
- **Warm Paper** (`warm-paper`): the page background.
- **Card White** (`card-white`): cards, keys, secondary buttons, the tab bar.
- **Sunken Paper** (`sunken-paper`): pressed states and the keypad display.
- **Hairline** (`hairline`): borders on secondary buttons, keys and the tab bar.
- **Muted Ink** (`muted-ink`): captions, inactive tabs, units.
- **Ring Track** (`ring-track`): the unfilled ring.
- **Error Brick** (`error-brick`): failed saves only.

### Named Rules
**The Never-Red Rule.** No amount is ever shown in red or as an error. Over goal is Dusk Violet and reads "N over". Error Brick is for things that actually failed, like a save.

**The Meaning-Only Rule.** Ember, Sprout and Dusk Violet appear only when they mean food, activity or over goal. Decoration uses neutrals.

**The Contrast Floor Rule.** Every text color is at least 4.5:1 on Warm Paper and Card White, and every ring color at least 3:1 against Ring Track (WCAG 2.2 AA). Recheck when a color changes.

## Typography

**Display Font:** system-ui (with -apple-system, Segoe UI, Roboto, sans-serif)
**Body Font:** the same system stack

**Character:** The phone's own font, so nothing downloads on a cold start and the app feels native. Hierarchy comes from size and weight, not from a second family.

### Hierarchy
- **Display** (700, 3.5rem, 1): remaining calories in the ring, and other hero numbers.
- **Headline** (700, 1.75rem, 1.2): screen titles; the keypad display.
- **Title** (700, 1.375rem, 1.2): section headings, stepper values, keypad keys, delta labels.
- **Body** (400, 1rem, 1.45): everything else.
- **Label** (400, 0.875rem): captions such as "remaining" and "over", and muted notes. Tab labels under icons use the one smaller step, 0.75rem.

### Named Rules
**The Steady Digits Rule.** Every number that changes uses tabular figures (the `numeric` class) so digits don't jiggle while counting.

**The True Minus Rule.** Negative changes use the minus sign "−" (U+2212), never a hyphen.

## Layout

Single column, mobile first, centered with a maximum width of 40rem on larger screens (`--content-max`). Spacing is on a 4 px grid (4, 8, 12, 16, 24, 32, 48). The bottom tab bar is fixed and 56 px tall plus the device's safe-area inset; screens pad their bottom so nothing hides behind it, and the toast floats 12 px above it. Primary actions stack full-width; secondary actions wrap in a row with 8 px gaps.

## Elevation & Depth

Flat, tonal layering. Depth comes from Card White on Warm Paper and Sunken Paper for pressed or inset areas, not from shadows. The one shadow belongs to things that float above the page.

### Shadow Vocabulary
- **Raised** (`box-shadow: 0 4px 16px rgb(31 27 22 / 0.12)`): the undo toast. Nothing that sits in the page flow.

### Named Rules
**The Only-Floaters-Cast Rule.** If it scrolls with the page, it has no shadow.

## Shapes

Soft, friendly geometry. Regular buttons and stepper buttons are full pills (999px). Big actions and cards use generously curved corners (14px). Keys and small list rows use gently curved corners (8px). The progress ring is a thick round-capped stroke on a track of the same width, starting at twelve o'clock and running clockwise.

## Components

### Buttons
Bold and thumb-sized, with a firm, instant squeeze.
- **Shape:** full pill (999px); `large` uses 14px corners.
- **Primary:** Ink fill, white bold label, 44px minimum height. One per screen area: the action you most likely want.
- **Secondary:** Card White with a Hairline border, Ink label.
- **Quiet:** no fill until hovered (Sunken Paper).
- **Large:** 56px tall, 1.125rem label, 14px corners; for the home screen's "+ Food", "Start workout" and "Weigh in".
- **Pressed:** scales to 95% and darkens (Pressed Ink or Sunken Paper) instantly, with no transition.
- **Focus:** 3px Dusk Violet outline, offset 2px. **Disabled:** 45% opacity.

### Inputs / Fields
Numbers are never typed with the phone keyboard (user story 55).
- **Stepper:** − and + secondary pill buttons around a bold tabular value; each side disables at its limit. The screen passes the step in the user's units (±5 lb or ±2.5 kg for lifts).
- **Keypad:** a Sunken Paper display (Headline size, unit in Muted Ink) above a 3×4 grid of Card White keys (52px tall, 8px corners, bold Title digits) with ⌫ labelled "Backspace". Keys press like buttons.

### Navigation
- **Tab bar:** five equal tabs (Home, Diary, Workouts, Progress, Profile), each a 24px line icon over a 0.75rem label. Inactive tabs are Muted Ink; the active tab is Ink and medium weight, and marked as the current page for screen readers. Card White with a Hairline top border, fixed to the bottom.

### Progress Ring (signature)
The day at a glance (user stories 21, 24). Remaining sits inside in Display type with a Label caption. The first lap is Ember and fills by the share of the goal used (eaten minus burned), pulling back when activity is logged. Over goal, a Dusk Violet second lap is drawn over the full first lap, and the number and caption turn Dusk Violet Text: "1,530 over". The ring and number are drawn from one animated value, so they always move together. Screen readers hear the real value, such as "300 over".

### Motion Primitives (signature)
Timing lives in TypeScript (`frontend/src/app/motion/timing.ts`), and every one respects reduced motion (ADR-0013).
- **Animated number:** counts to the new value in 500ms, ease-out cubic; a change mid-count continues from the value on screen.
- **Delta label:** "−430" in Ember Text or "+250" in Sprout Text rises into the number and fades over 600ms. It never takes taps. With reduced motion it does not appear.
- **Color pulse:** the card flashes Ember Tint or Sprout Tint and fades over 450ms. With reduced motion the tint is held for 450ms and removed with no fade.

### Undo Toast
- **Style:** Ink fill, white text, 14px corners, Raised shadow, at most 28rem wide, 12px above the tab bar. A bold white "Undo" on the right.
- **Behavior:** one at a time; a new toast replaces the old one and gets its own 5 seconds. Slides up over 200ms, or simply appears with reduced motion. Announced to screen readers.

## Do's and Don'ts

### Do:
- **Do** use the tokens in `styles.css` by name; never a raw color, font size, spacing step or radius in component CSS. A size used by one component only may stay literal; once a second component needs it, make it a token (ADR-0011).
- **Do** let the real value update at once and animate only what is drawn.
- **Do** pair every color meaning with a sign or word: "−430", "+250", "N over".
- **Do** keep every tap target at least 44px, and the main logging actions 56px.
- **Do** label icon-only and symbol buttons for screen readers with a name that is unique on the screen.

### Don't:
- **Don't** show any amount in red, or treat going over goal as an error.
- **Don't** make anyone wait for an animation, or queue animations one after another.
- **Don't** open the phone keyboard for numbers; use the stepper or keypad.
- **Don't** add shadows to cards or anything that scrolls with the page.
- **Don't** ask "are you sure?"; act at once and offer Undo (discarding an active workout is the only exception).
