# 01: Walking skeleton

**What to build:** A single deployable app where Spring Boot serves the Angular PWA shell from the same origin, and the shell displays a status message read from Postgres through the API. All four test harnesses from the spec exist with one passing example each, and CI runs them on every push. See spec: Architecture, Testing Decisions. ADR-0001.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] One build produces one Spring Boot artifact that serves the built Angular app and the REST API on the same origin
- [ ] Angular app uses standalone components and signals, and is installable as a PWA (manifest + service worker)
- [ ] Postgres schema is managed by Flyway; the first migration creates whatever the status check reads
- [ ] OpenAPI documentation is served by the app
- [ ] Seam 1: an HTTP integration test runs against real Postgres via Testcontainers
- [ ] Seam 2: a domain unit test harness exists with an example test
- [ ] Seam 3: a frontend unit test harness exists with an example test
- [ ] Seam 4: a Playwright test opens the app and sees the status message
- [ ] GitHub Actions runs all four test layers on every push and fails the build on any failure
- [ ] A README explains how to run the app and each test layer locally
