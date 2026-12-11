# Product

<!-- impeccable:product-schema 1 -->

**Name:** Spoonlift (ticket 25). A spoon for eating, a lift in the gym: food and lifting in one app.

The full product definition is [the v1 spec](.scratch/v1/spec.md), with terms in [GLOSSARY.md](GLOSSARY.md) and decisions in [docs/adr/](docs/adr/). This file is a short summary for design work. Where the two disagree, the spec wins.

## Platform

web

## Users

- **Daily users:** the author and a few friends. They log food, lifts and body weight on their phones several times a day, often one-handed and mid-set, and often in a gym with poor signal.
- **Evaluators:** interviewers who tap "Try demo" and judge the app within a minute, using about 60 days of seeded history.

## Product Purpose

One app where workouts and weight are as fast to log as food, and one home screen gives an honest picture of the day: calories eaten, burned and remaining. It succeeds if logging any of the three takes seconds and people keep logging every day.

## Positioning

- Lifting is first-class. Sets prefill from last session, so repeating a set takes one tap, and logging works offline.
- Burn from lifting and cardio flows into the day's remaining calories.
- It rewards consistency, not deficits: going over goal shows as "N over", never red, and never breaks a streak.

## Operating Context

The app is used on a phone between sets, at meals and on the scale, in short bursts. Speed beats depth, and motion should make each log feel rewarding without slowing it down (spec: Motion and feel).

## Capabilities and Constraints

See the spec's Implementation Decisions. For design work, these constraints matter most:

- Every log starts with one tap from home.
- No confirmation dialogs; use undo instead. Discarding an active workout is the only confirm.
- Steppers and an on-screen keypad, never the phone's full keyboard, for numbers.
- Animation never blocks input or delays a state change.

## Evidence on Hand

No real testimonials, users or metrics yet; do not invent any. The demo account's seeded data is the only showcase content.

## Product Principles

1. Logging speed first: count taps, and remove one if you can.
2. Honest numbers: estimates are labeled "≈", and nothing changes the past silently.
3. Reward showing up: streaks and celebrations reward consistency, never punish a big day.
4. Motion confirms, never gates.

## Accessibility & Inclusion

Target WCAG 2.2 AA: text contrast, 44 px minimum tap targets, keyboard and screen-reader support. All motion respects `prefers-reduced-motion`: numbers change instantly and pulses become plain color changes.
