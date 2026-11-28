# 23: Celebrations

**What to build:** Small, non-blocking celebrations for finishing a workout, setting PRs (on the finish screen), and reaching streak milestones. They never delay the next action and respect reduced motion. See spec: Motion primitives; user stories 109, 110.

**Blocked by:** 14 (PRs), 22 (Streaks and weekly workouts)

**Status:** ready-for-agent

- [ ] Finish screen celebrates a finished workout and each PR
- [ ] Streak milestones (e.g. 7, 30, 100 days) trigger a celebration once each
- [ ] Celebrations never block input or delay navigation
- [ ] Reduced motion replaces animation with a static acknowledgment
- [ ] No messaging ever references deficits or going over goal negatively
