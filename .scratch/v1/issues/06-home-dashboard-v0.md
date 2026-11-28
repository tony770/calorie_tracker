# 06: Home dashboard v0

**What to build:** The real home screen backed by a dashboard endpoint for a local date. With nothing logged yet, it shows the user's goal as remaining, the ring, the eaten / burned / protein row, the three big action buttons, and the bottom tabs leading to placeholder Diary, Workouts, and Progress screens and the real Profile. See spec: Dashboard read model, Screens; user stories 19–21, 25, 28.

**Blocked by:** 04 (Onboarding and profile), 05 (Design system and motion basics)

**Status:** ready-for-agent

- [ ] Dashboard endpoint returns goal, eaten, burned, remaining (goal − eaten + burned), protein, and protein target for a requested local date
- [ ] The goal used is the one effective on that date
- [ ] Home shows remaining with the animated number and the progress ring
- [ ] Home shows eaten, burned (with "≈"), and protein (against target if set)
- [ ] "+ Food", "Start workout", and "Weigh in" buttons are present (they may lead to placeholders until their tickets land)
- [ ] Bottom tabs: Home, Diary, Workouts, Progress, Profile
- [ ] Integration test covers dashboard totals and goal-by-date
