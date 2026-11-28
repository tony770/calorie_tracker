# 07: Quick weigh-in

**What to build:** From home, the user weighs in in two taps. A second weigh-in on the same local date replaces the first with a notice. Weigh-ins can be logged for past dates. This ticket introduces the shared optimistic update layer (instant UI, rollback with a message on failure, undo toast instead of confirmation) that later tickets reuse. See spec: Weight module, Optimistic update layer; user stories 34, 35, 37–39, 43.

**Blocked by:** 06 (Home dashboard v0)

**Status:** ready-for-agent

- [ ] "Weigh in" on home opens a quick entry prefilled with the latest weigh-in; saving takes one more tap
- [ ] Stepper increments follow the user's units (±0.1 kg or ±0.2 lb fine adjustment is acceptable; whole numbers via keypad)
- [ ] Weigh-ins are unique per user per local date; a same-day save replaces and the UI says so
- [ ] Past local dates can be chosen
- [ ] The UI updates before the server responds and rolls back with a message if the save fails
- [ ] An undo toast appears for about 5 seconds after save
- [ ] The optimistic update layer is reusable by other features
- [ ] Integration tests: same-day replacement, past date, cross-user isolation
- [ ] Seam 4 Playwright flow: weigh in from home
