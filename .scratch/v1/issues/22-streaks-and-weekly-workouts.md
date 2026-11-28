# 22: Streaks and weekly workouts

**What to build:** Home shows a streak of consecutive local dates with any logged entry (food, workout, cardio, or weigh-in), with one missed day per rolling week forgiven. Home and the Workouts tab show "N workouts this week". Going over goal never affects the streak. Streaks are derived, never stored. See spec: Domain math module, Dashboard read model; user stories 83, 106–108. ADR-0006.

**Blocked by:** 17 (Cardio logging), 18 (Quick-add food and Diary)

**Status:** ready-for-agent

- [ ] Pure domain function computes the streak from the set of local dates with entries, with one grace day per rolling 7 days
- [ ] Dashboard returns the streak and this week's workout count
- [ ] Over-goal days count the same as any other logged day
- [ ] Domain unit tests: grace day at week boundaries, two misses in a week, gaps, today not yet logged, time zone edges
- [ ] Integration test: entries of each type count toward the streak
