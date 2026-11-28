# 03: Sign in with Google

**What to build:** A visitor signs in with Google, stays signed in on their phone through a server session, and can sign out. Automated tests sign in through a test-only login instead of Google. Every user-owned resource is scoped to the signed-in user, proven by a reusable cross-user isolation test pattern. Needs the author to create a Google OAuth client (free). See spec: Authentication and sessions, Ownership; user stories 1–3, 12. ADR-0002, ADR-0003.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-agent

- [ ] Google OAuth2/OIDC is the only login; no passwords are stored
- [ ] Sessions are stored in Postgres and carried in an HttpOnly, Secure, SameSite cookie
- [ ] CSRF protection is enabled and the Angular client sends the token on state-changing requests
- [ ] Unauthenticated API requests are rejected; the app shows a sign-in screen
- [ ] Sign out ends the session
- [ ] A test-only login exists only in the test profile and cannot be enabled in production
- [ ] A reusable integration test pattern verifies user A gets "not found" for user B's resources
- [ ] OAuth client credentials come from environment variables
