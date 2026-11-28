# ADR-0003: Google sign-in only, plus throwaway demo accounts

Status: accepted (2026-11-28)

## Context
Users are the author and a few friends. Email/password would require hashing, password reset, an email provider, and expiring tokens.

## Decision
OAuth2/OIDC "Sign in with Google" via Spring Security is the only login. A "Try demo" button creates a fresh demo account seeded with ~60 days of history, deleted by a scheduled job after 24 h.

## Alternatives considered
- Email/password: more surface area, and the riskiest data (passwords) to store.
- Read-only shared demo: visitors could not experience logging, which is the pitch.
- Shared writable demo reset nightly: concurrent visitors collide.

## Consequences
- We store no passwords.
- Demo seeding code doubles as development fixtures.
