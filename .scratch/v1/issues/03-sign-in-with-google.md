# 03: Sign in with Google

**What to build:** A visitor signs in with Google, stays signed in on their phone through a server session, and can sign out. Automated tests sign in through a test-only login instead of Google. Every user-owned resource is scoped to the signed-in user, proven by a reusable cross-user isolation test pattern. Needs the author to create a Google OAuth client (free). See spec: Authentication and sessions, Ownership; user stories 1–3, 12. ADR-0002, ADR-0003.

**Blocked by:** 01 (Walking skeleton)

**Status:** resolved

- [x] Google OAuth2/OIDC is the only login; no passwords are stored
- [x] Sessions are stored in Postgres and carried in an HttpOnly, Secure, SameSite cookie
- [x] CSRF protection is enabled and the Angular client sends the token on state-changing requests
- [x] Unauthenticated API requests are rejected; the app shows a sign-in screen
- [x] Sign out ends the session
- [x] A test-only login exists only in the test profile and cannot be enabled in production
- [x] A reusable integration test pattern verifies user A gets "not found" for user B's resources
- [x] OAuth client credentials come from environment variables

## Comments

**2026-12-01: in-repo work done; Google OAuth client setup left for the human.** Create the OAuth client and set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` on Railway (README, "Google sign-in setup") **before pushing**: the prod profile now refuses to start without them, so a deploy without them fails its health check and Railway keeps the previous version. Mark resolved once signing in with Google works on the public URL.

Design choices and the ADRs they follow:
- **Spring Session JDBC with Flyway-owned tables** (`V2__users_and_sessions.sql`, schema copied from spring-session-jdbc 3.5), cookie `SESSION`: HttpOnly, Secure, SameSite=Lax. ADR-0002.
- **SameSite=Lax, not Strict.** Google's redirect back to `/login/oauth2/code/google` is a cross-site navigation; with Strict the session (and the OAuth state in it) would be missing and sign-in would fail. ADR-0002 only says "SameSite". New decision.
- **30-day session timeout and cookie max-age**, for user story 2 ("stay signed in on my phone"). Server-side expiry slides with use; the cookie lasts 30 days from sign-in. New decision.
- **CSRF: cookie token (`XSRF-TOKEN`, readable by JS) plus the Spring Security SPA handler**; Angular's built-in XSRF support sends `X-XSRF-TOKEN`. Spring Security 6.5 has no `csrf().spa()`, so the handler is the reference-docs version. ADR-0002.
- **Users keyed by Google `sub`**, not email; email and name refresh on each sign-in. ADR-0003.
- **The session holds only `SignedInUser(userId)`**, not Google's OIDC user and ID token. That means less is stored, and there is less to fail deserialization after a Spring Security upgrade. Spring Session indexes sessions by user id, so "sign out everywhere" is a delete by principal name. ADR-0002 (consequence: logout-everywhere is a row delete).
- **API requests without a session get 401, never a redirect.** The Angular app is the sign-in page (`loginPage("/")`), and any 401 returns it to the sign-in screen. New decision.
- **Service worker excludes `/oauth2/**`, `/login/**` and `/api/**` from navigation handling**, so the sign-in redirect and Google's callback reach the server instead of the cached app shell. New decision.
- **`forward-headers-strategy: framework` in prod**, so the OAuth redirect URI is `https://<public domain>` behind Railway's proxy. New decision.
- **Test login (`POST /api/test-login`)** exists only in the `test` profile and signs in through the same find-or-create path as Google. It cannot run in a deployment in three ways: the image always includes `prod` (`-Dspring.profiles.include=prod`), the app refuses to start when `test` is active together with `prod` or on Railway (`RAILWAY_ENVIRONMENT_NAME`), and CI checks that the image refuses `SPRING_PROFILES_ACTIVE=test`. ADR-0003 (Google is the only real login).
- **Cross-user isolation pattern: `CrossUserIsolationContract`.** Each user-owned resource adds a `<Resource>IsolationIT` that checks 404 (never 403) on read, update and delete, no list leakage, and 401 when signed out. It is proven now by a test-only in-memory `OwnedNotesFixture`, because no real user-owned resource exists yet. Spec: Ownership.
- **Prod fail-fast extended** (`RequireDatabaseVariablesInProd` became `ProdStartupChecks`): `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are now required in prod. Follows ticket 02's decision.

Verification: Seam 1 ITs (17), domain/unit tests, frontend unit tests (5) and Playwright (3) pass locally. This machine has no Docker, so the ITs ran against a local Postgres 14 through a temporary, uncommitted override. CI runs them on Testcontainers Postgres 17. The real Google round trip can't be tested automatically and is verified at setup.

**2026-12-01: done.** Deployed `8cf644f` at https://calorietracker-production-0ed32b2f.up.railway.app after CI passed both jobs ([run](https://github.com/tony770/calorie_tracker/actions/runs/46757185406)). `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set as Railway service variables. On the live site, `/api/me` without a session returns 401, the Google redirect URI is `https://…/login/oauth2/code/google`, and `/api/test-login` is refused (403). The author confirmed that signing in with Google and signing out both work on the public URL.
