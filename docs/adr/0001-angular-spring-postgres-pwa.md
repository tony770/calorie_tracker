# ADR-0001: Angular + Spring Boot + Postgres, shipped as a PWA from one origin

Status: accepted (2026-11-28)

## Context
Solo developer with Angular, Spring Boot, and Postgres experience. The app is mobile-first, used daily, and a portfolio piece. Product polish (animation, logging speed) is the differentiator, not the stack.

## Decision
- Frontend: current Angular, standalone components, signals for state (no NgRx). Installable PWA.
- Backend: Spring Boot 3, Java 21, Spring Data JPA, Flyway migrations. REST + JSON, documented with OpenAPI.
- Spring Boot serves the built Angular bundle, so the app is one origin and one deployable.
- Host on Railway (app + Postgres). GitHub Actions CI runs tests on every push.

## Alternatives considered
- Next.js/React: better animation ecosystem and more job listings, but learning three new tools at once while building a large app.
- Supabase: free auth, but removes the Spring backend where the interesting domain logic lives.
- AWS: resume value, but setup and cost risk outweigh it at this scale.

## Consequences
- Same origin means no CORS and simple cookie auth (ADR-0002).
- Animations use Angular animations / Web Animations API and `requestAnimationFrame`.
