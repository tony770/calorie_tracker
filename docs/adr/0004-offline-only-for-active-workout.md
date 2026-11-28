# ADR-0004: Offline support only for the active workout

Status: accepted (2026-11-28)

## Context
Gyms often have poor signal. If logging a set requires the network, the core pitch fails exactly where it matters.

## Decision
The active workout lives in browser storage and syncs to the server when finished. All other features are online-only with optimistic UI and rollback on failure.

## Alternatives considered
- Online only: fragile in the main use case.
- Full offline-first with background sync and conflict resolution: a project in itself.

## Consequences
- Only one device should run a given active workout.
- Finishing a workout retries until the sync succeeds; the "resume workout" bar persists until then.
