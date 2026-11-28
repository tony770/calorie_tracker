# ADR-0009: Store metric, display in user units

Status: accepted (2026-11-28)

## Decision
Weights are stored in kg as `numeric(7,3)`, distances in km. The user's display units drive conversion and stepper increments (±5 lb / ±2.5 kg).

## Alternatives considered
- Storing value + unit: every calculation must convert first.

## Consequences
- MET, PR, and trend math run in one unit system. The precision keeps 225 lb round-tripping exactly.
