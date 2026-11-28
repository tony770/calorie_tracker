# ADR-0002: Server sessions in an HttpOnly cookie, not JWT

Status: accepted (2026-11-28)

## Context
A single web app talking to a single backend on the same origin (ADR-0001).

## Decision
Spring Security session stored in Postgres via Spring Session, identified by an HttpOnly, Secure, SameSite cookie. CSRF protection enabled.

## Alternatives considered
- JWT in localStorage: readable by any injected script (XSS), and cannot be revoked before expiry. Its benefits (stateless verification across many services, native clients) do not apply here.

## Consequences
- Logout-everywhere is a row delete.
- Requires the frontend and API to share an origin.
