# 15: Workout history and editing

**What to build:** The Workouts tab lists past workouts by date. Users open a past workout to edit sets, duration, or exercises, or delete it with undo. Because PRs and burn are derived, edits immediately change PRs, last-session prefill, and that day's burned. See spec: Workout module, Derived data; user stories 80–82. ADR-0006.

**Blocked by:** 14 (PRs)

**Status:** ready-for-agent

- [ ] Workout history grouped by local date, newest first
- [ ] Past workouts can be edited (sets, exercises, duration) and deleted with an undo toast
- [ ] Editing a set that was a PR so it no longer is removes that PR everywhere
- [ ] Dashboard burned for that date reflects edits and deletes
- [ ] Integration tests: PR recalculation after edit and delete; burned updates; isolation
