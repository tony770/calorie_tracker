# 06: Home dashboard v0

**What to build:** The real home screen backed by a dashboard endpoint for a local date. With nothing logged yet, it shows the user's goal as remaining, the ring, the eaten / burned / protein row, the three big action buttons, and the bottom tabs leading to placeholder Diary, Workouts, and Progress screens and the real Profile. See spec: Dashboard read model, Screens; user stories 19–21, 25, 28.

**Blocked by:** 04 (Onboarding and profile), 05 (Design system and motion basics)

**Status:** resolved

- [x] Dashboard endpoint returns goal, eaten, burned, remaining (goal − eaten + burned), protein, and protein target for a requested local date
- [x] The goal used is the one effective on that date
- [x] Home shows remaining with the animated number and the progress ring
- [x] Home shows eaten, burned (with "≈"), and protein (against target if set)
- [x] "+ Food", "Start workout", and "Weigh in" buttons are present (they may lead to placeholders until their tickets land)
- [x] Bottom tabs: Home, Diary, Workouts, Progress, Profile
- [x] Integration test covers dashboard totals and goal-by-date

## Comments

**2026-12-10, on resolving.** Built in commits e2e1ee6 to 05c2537; the developer wrote `DashboardController`. Notes for later tickets:

- **Eaten, burned and protein are hard-coded to 0** in `DashboardController`, each labelled with the ticket that replaces it (13, 17, 18). Those tickets must add a `DashboardApiIT` case with non-zero totals: today nothing tests the `− eaten + burned` arithmetic on the server.
- **Read model fields still to come:** trend summary (08), streak and weekly workouts (22), whether the day has entries.
- **The protein target has no history.** `Profiles.targetsOn` returns the current target for any date, so a past day shows today's target. The spec doesn't ask for target history.
- **Home's today is read once**, when Home opens. Left open past midnight, it shows yesterday until the user switches tabs and back.
- **The action buttons are links to placeholder tabs.** Ticket 07 makes "Weigh in" open the weigh-in (the spec's E2E flow "weigh in from home"); ticket 10 makes "Start workout" start one; 18/19 point "+ Food" at food logging.
- **A dashboard 404 means no goal yet on the device's day** (the device's date falls before the onboarding date). Home says so and links to Profile, where saving makes the goal apply from today.
- **Not yet shared:** four ITs each build their own onboarding form (`OnboardingApiIT`, `ProfileApiIT`, `CalorieGoalApiIT`, `DashboardApiIT`); a shared test helper is a candidate refactor.
- **Old shell leftovers stay for now:** "Signed in as", the status message and Sign out still sit under each screen; Sign out belongs on Profile eventually. `e2e/tests/status.spec.ts` relies on the status message.
- **E2E locally:** the local Postgres rejects `postgres`/`postgres`; the suite was run against a throwaway `postgres:17-alpine` container (`SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:55432/calorie_tracker`).
- **Side task:** ADR-0014 records why numbers use our own keypad, not the phone's keyboard.
