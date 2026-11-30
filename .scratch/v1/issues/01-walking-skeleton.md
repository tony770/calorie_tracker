# 01: Walking skeleton

**What to build:** A single deployable app where Spring Boot serves the Angular PWA shell from the same origin, and the shell displays a status message read from Postgres through the API. All four test harnesses from the spec exist with one passing example each, and CI runs them on every push. See spec: Architecture, Testing Decisions. ADR-0001.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] One build produces one Spring Boot artifact that serves the built Angular app and the REST API on the same origin
- [x] Angular app uses standalone components and signals, and is installable as a PWA (manifest + service worker)
- [x] Postgres schema is managed by Flyway; the first migration creates whatever the status check reads
- [x] OpenAPI documentation is served by the app
- [x] Seam 1: an HTTP integration test runs against real Postgres via Testcontainers
- [x] Seam 2: a domain unit test harness exists with an example test
- [x] Seam 3: a frontend unit test harness exists with an example test
- [x] Seam 4: a Playwright test opens the app and sees the status message
- [x] GitHub Actions runs all four test layers on every push and fails the build on any failure
- [x] A README explains how to run the app and each test layer locally

## Comments

**2026-11-29: done.** Implemented in `fe90b2d`, `c4f2e90`, `5fa61ce` and `32fd8e1`. CI passed all four test layers on GitHub ([run](https://github.com/tony770/calorie_tracker/actions/runs/46349301372)).

Decisions not covered by an ADR:
- Database connection uses Spring's standard `SPRING_DATASOURCE_*` env vars. Railway's `DATABASE_URL` (`postgres://…`) is not a JDBC URL.
- Test runners: Seam 1 classes are `*IT` (failsafe, `mvn verify`); Seam 2 classes are `*Test` (surefire).
- `StoredKg` rounds to 3 dp HALF_UP (ADR-0009 only states `numeric(7,3)`). It exists as the Seam 2 example and is not yet used. Ticket 04 may keep or replace it.
- `application.yml` ships localhost `postgres`/`postgres` defaults for local dev. Ticket 02 should decide whether deploys must fail fast without env vars.
- Seam 3's example tests the app shell; the active workout store tests start with ticket 10 (log a workout).
