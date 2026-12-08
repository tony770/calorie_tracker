# Calorie Tracker

**Workouts and weight are as fast to log as food.**

A mobile-first web app that combines calorie tracking, a workout log, and weight tracking in one place. Most calorie apps make workout logging tedious and bury weight tracking. This app puts all three on one home screen and makes every log one or two taps.

> **Status:** early development. The walking skeleton (ticket 01) is in place: one Spring Boot app serving the Angular PWA and a status message read from Postgres. It deploys to Railway (ticket 02, see [Deploying](#deploying-railway)). Sign in with Google is in place (ticket 03).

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
java -jar target/calorie-tracker.jar
```

Open <http://localhost:8080>. The API is under `/api`, OpenAPI JSON at `/v3/api-docs`, Swagger UI at `/swagger-ui.html`. Flyway applies migrations on startup.

The database defaults to `jdbc:postgresql://localhost:5432/calorie_tracker` as `postgres`/`postgres`. Override with `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD`.

### Signing in locally

Google sign-in needs an OAuth client (see [Google sign-in setup](#google-sign-in-setup)). Export its credentials before starting the app; without them the app still starts, but the Google button leads to a Google error page:

```sh
export GOOGLE_CLIENT_ID=...apps.googleusercontent.com
export GOOGLE_CLIENT_SECRET=...
```

Add `http://localhost:8080/login/oauth2/code/google` as an authorized redirect URI on the client.

The session cookie is always `Secure`. Chrome and Firefox accept it on `http://localhost`; Safari does not, so use Chrome for local sign-in.

Automated tests sign in without Google through a **test login** (`POST /api/test-login` with `{"subject", "email", "name"}`). It exists only when the `test` profile is active (`--spring.profiles.active=test`), and the app refuses to start if `test` and `prod` are both active.

For frontend work with live reload, run the backend as above and `npm start` in `frontend/`. The dev server proxies `/api` to port 8080.

The design system is described in [`DESIGN.md`](DESIGN.md). To see every building block (ring, animated number, delta label, pulse, buttons, steppers, keypad, undo toast), open `http://localhost:4200/playground` while `npm start` runs. It needs no backend or sign-in, has a switch to force reduced motion, and is left out of production builds.

### Run the tests

The spec defines four test layers ("seams"). CI runs all four on every push (`.github/workflows/ci.yml`).

| Seam | What it covers | Command |
|---|---|---|
| 1. HTTP API | Real HTTP requests against the app on real Postgres (Testcontainers), signed in through the test login. Classes named `*IT`. Needs Docker. | `cd backend && ./mvnw verify` |
| 2. Domain math | Plain JUnit tests on pure functions. Classes named `*Test`. | `cd backend && ./mvnw test -Dskip.frontend` |
| 3. Frontend unit | Angular unit tests (Vitest). | `cd frontend && npm test` |
| 4. End-to-end | Playwright in a mobile Chrome profile against the packaged jar, started with the `test` profile so tests can use the test login. Needs Postgres running. | `cd e2e && npm ci && npx playwright install chromium && npm test` |

Seam 4 starts the jar from `backend/target/` itself, so build it first (`./mvnw package -DskipITs`). To point it at an app that is already running, set `E2E_BASE_URL`.

`-Dskip.frontend` skips the Angular build for fast backend-only loops.

**Cross-user isolation.** Every user-owned resource gets a `<Resource>IsolationIT` that extends `CrossUserIsolationContract` (in `backend/src/test`). The contract checks that another user gets 404 for the resource on read, update and delete, and never sees it in their list. `OwnedNotesIsolationIT` is the template to copy.

## Deploying (Railway)

The app runs on Railway as one service built from the root [`Dockerfile`](Dockerfile), next to a Railway Postgres database. Every push to `main` deploys, but only after the CI workflow passes.

How a deploy works:

- The image runs with the `prod` profile. It reads the database only from `SPRING_DATASOURCE_URL`, `_USERNAME` and `_PASSWORD`, and Google sign-in from `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. It refuses to start if any is missing, and never falls back to the local defaults.
- Sessions are stored in Postgres, so a redeploy does not sign anyone out.
- Flyway applies pending migrations when the app starts. The health check (`/api/status`) only passes once migrations have run and Postgres answers, so a broken deploy never replaces the live one.
- The JVM heap is capped at 320 MB (`JAVA_TOOL_OPTIONS` in the Dockerfile) to keep memory cost predictable. A Railway variable with the same name overrides it.
- CI's `image` job builds the same Dockerfile and boots it against Postgres, so a broken image fails CI and is never deployed.

### One-time setup

1. **Project**: in Railway, create a project from this GitHub repo. Railway detects the root `Dockerfile`.
2. **Database**: add a PostgreSQL database to the project (**+ New → Database → PostgreSQL**).
3. **Variables**: on the app service, add these, using reference variables so no secret is ever committed. Check the variable names in the Postgres service's **Variables** tab.
   ```
   SPRING_DATASOURCE_URL=jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}
   SPRING_DATASOURCE_USERNAME=${{Postgres.PGUSER}}
   SPRING_DATASOURCE_PASSWORD=${{Postgres.PGPASSWORD}}
   PORT=8080
   GOOGLE_CLIENT_ID=<from Google sign-in setup below>
   GOOGLE_CLIENT_SECRET=<from Google sign-in setup below>
   ```
4. **Health check**: app service **Settings → Deploy → Healthcheck Path**: `/api/status`.
5. **Deploy only after CI**: app service **Settings → Source**: branch `main`, then turn on **Wait for CI**. Accept the GitHub permissions banner if Railway shows one. The toggle only appears because `ci.yml` lists `main` under `on: push: branches`.
6. **Public URL**: app service **Settings → Networking → Generate Domain**, target port `8080` (matches the `PORT` variable).
7. **Watch paths**: app service **Settings → Build → Watch Paths**: `/backend/**`, `/frontend/**`, `/Dockerfile`, `/.dockerignore`. Commits that only change docs, tickets or e2e tests then don't redeploy.
8. **Usage limit**: on the workspace **Usage** page, choose **Set Usage Limits** and set a hard limit (minimum $10). If the limit is reached, Railway takes the services offline.

To check a deploy, open the public URL. It should show "Calorie tracker is up and connected to Postgres".

### Google sign-in setup

Free, one time, in the [Google Cloud console](https://console.cloud.google.com/):

1. Create a project (or reuse one).
2. **APIs & Services → OAuth consent screen**: choose **External**, fill in the app name and your email, and add the scopes `openid`, `email` and `profile`. While the app is in **Testing**, only the test users you list can sign in, so add yourself and your friends there.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**. Under **Authorized redirect URIs** add:
   - `https://<your Railway domain>/login/oauth2/code/google`
   - `http://localhost:8080/login/oauth2/code/google` (local development)
4. Copy the client ID and secret into the Railway variables `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and into your shell for local runs. Never commit them.
