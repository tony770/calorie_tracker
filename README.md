# Calorie Tracker

**Workouts and weight are as fast to log as food.**

A mobile-first web app that combines calorie tracking, a workout log, and weight tracking in one place. Most calorie apps make workout logging tedious and bury weight tracking. This app puts all three on one home screen and makes every log one or two taps.

> **Status:** early development. The walking skeleton (ticket 01) is in place: one Spring Boot app serving the Angular PWA and a status message read from Postgres.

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

### Prerequisites

- **JDK 21** (the Maven wrapper downloads Maven itself)
- **Node 24** and npm (only for `ng serve` and running frontend/e2e tests directly; the Maven build downloads its own pinned Node)
- **Postgres 17** with a `calorie_tracker` database, for running the app and the Playwright tests
- **Docker**, for the HTTP integration tests (Testcontainers starts a throwaway Postgres)

### Repository layout

| Folder | What it is |
|---|---|
| `backend/` | Spring Boot app (Maven). Its build also builds `frontend/` and bundles it into the jar. |
| `frontend/` | Angular PWA (standalone components, signals). |
| `e2e/` | Playwright end-to-end tests against the packaged app. |

### Run the app

```sh
createdb -U postgres calorie_tracker            # once
cd backend
./mvnw package -DskipITs                         # builds Angular + jar
java -jar target/calorie-tracker-0.0.1-SNAPSHOT.jar
```

Open <http://localhost:8080>. The API is under `/api`, OpenAPI JSON at `/v3/api-docs`, Swagger UI at `/swagger-ui.html`. Flyway applies migrations on startup.

The database defaults to `jdbc:postgresql://localhost:5432/calorie_tracker` as `postgres`/`postgres`. Override with `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD`.

For frontend work with live reload, run the backend as above and `npm start` in `frontend/`. The dev server proxies `/api` to port 8080.

### Run the tests

The spec defines four test layers ("seams"). CI runs all four on every push (`.github/workflows/ci.yml`).

| Seam | What it covers | Command |
|---|---|---|
| 1. HTTP API | Real HTTP requests against the app on real Postgres (Testcontainers). Classes named `*IT`. Needs Docker. | `cd backend && ./mvnw verify` |
| 2. Domain math | Plain JUnit tests on pure functions. Classes named `*Test`. | `cd backend && ./mvnw test -Dskip.frontend` |
| 3. Frontend unit | Angular unit tests (Vitest). | `cd frontend && npm test` |
| 4. End-to-end | Playwright in a mobile Chrome profile against the packaged jar. Needs Postgres running. | `cd e2e && npm ci && npx playwright install chromium && npm test` |

Seam 4 starts the jar from `backend/target/` itself, so build it first (`./mvnw package -DskipITs`). To point it at an app that is already running, set `E2E_BASE_URL`.

`-Dskip.frontend` skips the Angular build for fast backend-only loops.
