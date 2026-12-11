# 07: Quick weigh-in

**What to build:** From home, the user weighs in in two taps. A second weigh-in on the same local date replaces the first with a notice. Weigh-ins can be logged for past dates. This ticket introduces the shared optimistic update layer (instant UI, rollback with a message on failure, undo toast instead of confirmation) that later tickets reuse. See spec: Weight module, Optimistic update layer; user stories 34, 35, 37–39, 43.

**Blocked by:** 06 (Home dashboard v0)

**Status:** resolved

- [x] "Weigh in" on home opens a quick entry prefilled with the latest weigh-in; saving takes one more tap
- [x] Stepper increments follow the user's units (±0.1 kg or ±0.2 lb fine adjustment is acceptable; whole numbers via keypad)
- [x] Weigh-ins are unique per user per local date; a same-day save replaces and the UI says so
- [x] Past local dates can be chosen
- [x] The UI updates before the server responds and rolls back with a message if the save fails
- [x] An undo toast appears for about 5 seconds after save
- [x] The optimistic update layer is reusable by other features
- [x] Integration tests: same-day replacement, past date, cross-user isolation
- [x] Seam 4 Playwright flow: weigh in from home

## Comments

**2026-12-11, on resolving.** Built in commits 3e3c579 to 5b3a697. The developer chose to have every slice written this time. Notes for later tickets:

- **API:** `POST /api/weigh-ins` upserts on (user, local date) and returns `replacedWeightKg` (null for a new date). `GET`/`PUT`/`DELETE /api/weigh-ins/{id}` are owner-scoped (404 for anyone else). `PUT` changes only the weight; moving a weigh-in to another date is ticket 08's call (it collides with the unique key).
- **No server check on future dates.** The server can't know the client's today (ADR-0008); the date picker caps at today.
- **Optimistic update layer** is `frontend/src/app/optimistic.ts`: `run({ apply, revert, send, failureMessage, undo? })`. Undo runs through it too. Food logs, workouts edits and cardio should reuse it rather than calling `Toasts` directly.
- **`Toasts.fail()`** shows a failure in the toast slot, without Undo.
- **Home's "Weight X · date" line** is a stand-in; ticket 08 replaces it with the mini trend chart.
- **Home fetches `/api/profile` for display units.** Profile also fetches it. A shared profile store is a candidate once a third screen needs units.
- **Known edges, left as is:** undoing a replacement restores the weight but keeps the new `logged_at`; two saves on the same date while the first is still in flight can, if the second fails, leave a placeholder id (`-1`) in local state until Home reloads.
- **`WeighInRules` is public** (onboarding uses it from another package): ADR-0015 is amended for this.
- **The weigh-in stepper steps ±0.1 kg / ±0.2 lb**: ADR-0009 is amended to scope its ±2.5 kg / ±5 lb to lift weights. The optimistic layer and the weigh-in API are ADR-0016 and ADR-0017.
- **E2E locally:** Testcontainers needs `DOCKER_HOST=unix://$HOME/.colima/default/docker.sock` and `TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock` on this machine; the build needs JDK 21+ (`/opt/homebrew/opt/openjdk@25`). `weigh-in.spec.ts` blocks service workers so `page.route` can fail a save.

