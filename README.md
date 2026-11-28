# Calorie Tracker

**Workouts and weight are as fast to log as food.**

A mobile-first web app that combines calorie tracking, a workout log, and weight tracking in one place. Most calorie apps make workout logging tedious and bury weight tracking. This app puts all three on one home screen and makes every log one or two taps.

> **Status:** in planning. The V1 spec, tickets, and design decisions are written; implementation starts with ticket 01.

## What it does (V1)

- **Food logging**: search USDA foods, pick a serving, and log to a meal. Recent and favorite foods re-log in one tap; quick-add and custom foods cover everything else.
- **Workout log**: workouts, exercises, and sets. Each set is prefilled from last session, so repeating your numbers takes one tap. Includes a rest timer, warm-up sets, templates, history, and PR detection. Works offline in the gym.
- **Cardio and burn estimates**: net MET-based burn for cardio and lifting, added to the day's remaining calories.
- **Weight tracking**: one-tap weigh-ins with a smoothed trend line, so daily water swings don't hide real progress.
- **Home dashboard**: calories eaten, burned, and remaining with an animated progress ring and a weight trend.

### Design principles

- **Logging speed comes first.** Animations play on top of saved data and never delay input.
- **Consistency over deficits.** Streaks count days you logged anything; going over your goal is shown neutrally, never in red.
- **Honest estimates.** Burn is labeled "≈" and uses net MET so resting calories aren't double-counted.

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Angular (standalone components, signals), installable PWA |
| Backend | Spring Boot 3, Java 21, Spring Data JPA |
| Database | Postgres, Flyway migrations |
| Auth | Google sign-in, server sessions in an HttpOnly cookie |
| Testing | JUnit, Testcontainers, Playwright |
| Hosting | Railway, GitHub Actions CI |

The reasoning behind each choice is recorded as an Architecture Decision Record in [`docs/adr/`](docs/adr/).

## Project docs

- [V1 spec](.scratch/v1/spec.md): problem, user stories, implementation and testing decisions
- [Tickets](.scratch/v1/issues/): 24 vertical-slice tickets with blocking dependencies
- [Glossary](GLOSSARY.md): domain terms used across code and docs
- [ADRs](docs/adr/): key design decisions and the alternatives considered

## Running locally

Setup instructions will be added with the first implementation ticket.
