# ADR-0017: A weigh-in is saved by local date, then addressed by id

Status: accepted (2026-12-11; recorded after ticket 07 built it)

## Context
A user has at most one weigh-in per local date (ADR-0008), and a second weigh-in that day replaces the first "with a notice" (user story 39). Undo (ADR-0016) must be able to take a save back: delete a new weigh-in, or put back the weight a replacement overwrote. Every user-owned resource must also pass the cross-user isolation contract (`CrossUserIsolationContract`): another user gets 404 on read, update and delete.

## Decision
- `POST /api/weigh-ins` with `{ localDate, loggedAt, weightKg }` saves the weigh-in for that date: it inserts one, or replaces the one already there in place (same id). This is one `INSERT … ON CONFLICT (user_id, local_date) DO UPDATE` statement.
- The answer is `{ id, localDate, weightKg, replacedWeightKg }`. `replacedWeightKg` is null when the date had no weigh-in. It tells the client both what to say ("Replaced the earlier 80.2 kg") and which undo to offer.
- `GET`, `PUT` and `DELETE /api/weigh-ins/{id}` address a saved weigh-in. Every query matches the id and the signed-in user together, so another user's id is simply not found (404, never 403). `PUT` changes only the weight.
- The server does not reject a future local date: it can't tell the client's today (ADR-0008). The client offers no date after today.

## Alternatives considered
- **`PUT /api/weigh-ins/{localDate}`:** idempotent and reads naturally, since the date is the natural key. Rejected because the same path names a different weigh-in for each user. Another user's `PUT` to it creates their own weigh-in instead of getting 404, so the resource can't pass the isolation contract, and the shared test would need an exception for this one resource.
- **POST that refuses a second weigh-in on a date (409), then a separate "replace" call:** an extra round trip and an extra error path for an action the spec treats as normal.
- **Return 201 for a new weigh-in and 200 for a replacement:** the status code alone doesn't say what was replaced, so the body needs `replacedWeightKg` anyway. One status keeps the client simple.

## Consequences
- The client must wait for the POST's answer before it knows the id, so a new weigh-in shows with a placeholder id until then.
- Undoing a replacement puts back the weight but keeps the new `logged_at`. Nothing reads `logged_at` yet.
- Moving a weigh-in to another date (ticket 08's edit) would collide with the date's uniqueness and isn't offered by `PUT` today; it needs its own rule.
- Two first saves of the same date at the same moment can both report `replacedWeightKg: null`. The unique key still keeps a single weigh-in, so the cost is a toast that says "saved" instead of "replaced".
