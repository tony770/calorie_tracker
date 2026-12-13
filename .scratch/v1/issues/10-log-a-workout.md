# 10: Log a workout (tracer)

**What to build:** The thinnest complete workout flow. The user starts an empty workout, adds exercises, enters sets (reps × weight), and finishes. The active workout lives in browser storage, survives reloads, works offline, and shows a "Resume workout" bar on every tab. Finishing syncs the workout in one request, retrying until acknowledged without creating duplicates. Discarding asks for confirmation. See spec: Active workout store, Workout module; user stories 26, 51, 59, 63–67. ADR-0004.

**Blocked by:** 09 (Exercise catalog)

**Status:** ready-for-agent

- [ ] "Start workout" on home starts an empty active workout; it becomes "Resume workout" while one is active
- [ ] Exercises can be added (via the picker), removed, and reordered; sets can be added and removed
- [ ] The active workout store keeps state in browser storage and restores it on load
- [ ] Logging sets works with the network offline
- [ ] A "Resume workout" bar is visible on every tab while a workout is active
- [ ] Finishing submits the whole workout once, using a client-generated workout ID; retries never duplicate it
- [ ] Discarding an active workout is the only action that asks for confirmation
- [ ] Seam 3 tests with fake storage, clock, and API: restore after reload, retry until acknowledged, no duplicate on retry
- [ ] Integration test: finish endpoint is idempotent and scoped to the user

## Comments

**2026-12-13, from ticket 09.** Two things the workout flow has to settle:

- **Deleting an exercise that sets use.** `DELETE /api/exercises/{id}` deletes an own exercise today (no UI). Once sets reference exercises, refuse it (409) or decide what happens to the history.
- **The catalog offline.** The `Exercises` store holds the catalog in memory only, and creating an exercise needs the network. After a reload with no signal the picker is empty. Either keep the catalog in browser storage with the active workout (ADR-0004) or accept the gap.
