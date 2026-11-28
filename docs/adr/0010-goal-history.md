# ADR-0010: Calorie goal is a history, not a single value

Status: accepted (2026-11-28)

## Decision
Goals are stored as (`calorie_goal`, `effective_from`). Each local date uses the goal in effect on that date. Burn uses the latest weigh-in on or before the activity date, by the same rule.

## Consequences
Changing the goal never rewrites how past days are displayed.
