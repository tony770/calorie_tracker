# ADR-0008: Every entry stores a client-set local date

Status: accepted (2026-11-28)

## Context
Servers run in UTC; users live in different time zones. A 12:30 a.m. snack or a late dinner must land on the day the user means.

## Decision
Every entry stores `logged_at timestamptz` and `local_date date` (set by the client). The profile stores the user's IANA time zone. Users may log to a past local date. Weigh-ins are unique per (user, local_date).

## Consequences
- Daily totals, streaks, and history group by `local_date`.
- The server never derives a day from UTC.
