# 11: Last-session prefill and one-tap sets

**What to build:** Each set row is prefilled from the same set number in the exercise's last session, with last session's numbers shown in grey, so tapping ✓ logs it as-is. Reps and weight adjust with steppers in the user's units or a numeric keypad. Sets can be marked as warm-ups, which prefill from last session's warm-ups and never from working sets. See spec: Active workout store, Workout module ("last session"); user stories 52–58. ADR-0009.

**Blocked by:** 10 (Log a workout)

**Status:** ready-for-agent

- [ ] Backend answers "last session for exercise X" split into working and warm-up sets
- [ ] Set N of a working set prefills from last session's working set N; warm-ups from warm-ups
- [ ] Last session's numbers show in grey beside each row
- [ ] ✓ logs a prefilled set in one tap
- [ ] Steppers move ±5 lb or ±2.5 kg; tapping a number opens the numeric keypad
- [ ] Bodyweight exercises log reps with optional added weight; dumbbell weight is per hand
- [ ] Sets can be toggled between warm-up and working
- [ ] Seam 3 tests: prefill for working vs warm-up, more sets than last session, exercise never done before
- [ ] Seam 4 Playwright flow: start a workout, log a prefilled set with one tap, finish
