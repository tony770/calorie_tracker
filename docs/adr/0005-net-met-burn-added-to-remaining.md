# ADR-0005: Net MET burn, fully added to remaining

Status: accepted (2026-11-28)

## Context
Gross MET × kg × hours includes resting energy that the calorie goal already accounts for, double-counting over long sessions.

## Decision
- Net burn = `(MET − 1) × burn weight kg × hours`. Burn weight is the latest weigh-in on or before that date.
- Burned adds fully to remaining: `remaining = goal − eaten + burned`. Burn is displayed with "≈".
- Cardio requires duration; distance is optional (pace only). Intensity picks MET from the Compendium of Physical Activities.
- Lifting uses MET ≈ 3.5 with duration = first set → last set + buffer, editable, auto-closed after ~3 h of inactivity.
- The calorie goal is entered manually; no TDEE calculator in V1.

## Alternatives considered
- Partial eat-back (e.g. 50%), or burn shown for information only.
- Distance-only burn for running/walking (a second formula to maintain).

## Consequences
- One formula everywhere; easy to unit-test and explain.
