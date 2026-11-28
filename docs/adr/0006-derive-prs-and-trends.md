# ADR-0006: PRs, trends, and streaks are derived, never stored

Status: accepted (2026-11-28)

## Context
Users can edit or delete past workouts and weigh-ins. A stored `is_pr` flag would go stale on every edit.

## Decision
PRs (best e1RM via Epley for reps ≤ 12, heaviest weight, bodyweight most reps; working sets only), trend weight (EMA α ≈ 0.1), and streaks are computed from source data by query or service code.

## Consequences
- Fixing a typo fixes PR history automatically.
- Revisit with caching or a materialized view only if measured queries become slow.
