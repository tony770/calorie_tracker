# ADR-0009: Store metric, display in user units

Status: accepted (2026-11-28); amended 2026-12-11

## Decision
Weights are stored in kg as `numeric(7,3)`, distances in km. The user's display units drive conversion and stepper increments (±5 lb / ±2.5 kg).

## Alternatives considered
- Storing value + unit: every calculation must convert first.

## Consequences
- MET, PR, and trend math run in one unit system. The precision keeps 225 lb round-tripping exactly.

## Amendment (2026-12-11, ticket 07)
The ±5 lb / ±2.5 kg increments are plate steps for **lift weights** (sets). **Body weight** steps by ±0.2 lb or ±0.1 kg, a typical day-to-day change. Many digital bathroom scales read in 0.2 lb steps, and 0.2 lb (about 0.09 kg) is close to 0.1 kg. A different number is typed on the keypad (ADR-0014). Body weight is shown and typed to 0.1 in the user's units; storage stays at `numeric(7,3)` kg.

