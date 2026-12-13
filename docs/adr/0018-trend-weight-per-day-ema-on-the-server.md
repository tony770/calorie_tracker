# ADR-0018: Trend weight is a per-day EMA, computed on the server

Status: accepted (2026-12-12; ticket 08)

## Context
ADR-0006 says trend weight is an EMA with α ≈ 0.1, derived on read. It leaves open three things ticket 08 had to settle: what α means when weigh-ins are days apart, where the math runs, and what "the 7- and 30-day change" is measured against. Edits and deletes are optimistic (ADR-0016), so the client already changes weigh-ins before the server answers.

## Decision
- **α is per day.** A weigh-in `n` days after the previous one moves the trend `1 − (1 − α)^n` of the way toward itself, with α = 0.1. A daily weigh-in pulls 0.1; one after ten days away pulls 0.65, as daily weigh-ins of that weight over the gap would have. The first weigh-in is its own trend. The math is `TrendWeight` in the domain math module; it averages at full precision and rounds only the results to stored kg (ADR-0009).
- **The server computes it, the client never does.** `GET /api/weight-trend?localDate=…` returns every weigh-in with its trend, oldest first, plus `change7Kg` and `change30Kg`. The client sends its local date (ADR-0008).
- **The change over N days** is the trend on the given date minus the trend N days before it, where the trend on a date is that of the latest weigh-in on or before it. It is null when there is no weigh-in that far back.
- **On screen:** weigh-in dots move the moment an edit or delete is made; the trend line and numbers follow once the server has saved the change and the client fetches the trend again. Only the newest trend request's answer is kept.
- **The dashboard read model doesn't carry the trend** (the spec listed a "trend summary" there). Home reads `/api/weight-trend`, which it needs anyway for the mini chart's points.

## Alternatives considered
- **α per weigh-in, whatever the gap:** simpler, but a weigh-in after two weeks away moves the trend no more than tomorrow's would, so the line lags badly after a break.
- **Filling missing days by interpolation, then a daily EMA** (as in *The Hacker's Diet*): close to the same result, with more code and invented data points.
- **Also computing the EMA in TypeScript** so the line moves instantly: the domain math would live in two languages and could drift. The line trailing by one round trip was judged acceptable.

## Consequences
- In a user's first 30 days the 30-day change shows "—", and the 7-day change does the same in their first week.
- The trend is recomputed from all of a user's weigh-ins on every read. A user who weighs in daily for years has a few thousand rows; revisit (ADR-0006) only if that read is measured to be slow.
- Edits change only the weight (ADR-0017's `PUT`). Moving a weigh-in to another date is delete, then weigh in on the new date.
- Undoing a delete weighs in again on that date: the weigh-in gets a new id and its `logged_at` becomes the time of the undo, since the client never held the original.
- A weigh-in the server hasn't answered for yet (no id) can't be edited or deleted; its buttons are disabled until it has one.
