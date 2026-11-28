# 14: PRs

**What to build:** When a logged working set beats all prior working sets of that exercise, it gets a small non-blocking PR badge; the finish screen lists the session's PRs. PRs are derived from history, never stored. See spec: Domain math module, Derived data; user stories 69–73. ADR-0006.

**Blocked by:** 11 (Last-session prefill and one-tap sets), 13 (Duration, lifting burn, and finish screen)

**Status:** ready-for-agent

- [ ] e1RM uses Epley, weight × (1 + reps/30), only for sets with 12 reps or fewer
- [ ] Primary PR: best e1RM; secondary badge: heaviest weight; bodyweight exercises: most reps (with added weight considered)
- [ ] Warm-up sets never count
- [ ] Badge appears on the set when logged during the workout (using history fetched at workout start), without interrupting logging
- [ ] Finish screen lists PRs for the session, confirmed by the server
- [ ] No PR flag is persisted
- [ ] Domain unit tests: 12 vs 13 reps, ties, warm-ups excluded, bodyweight, first-ever session
