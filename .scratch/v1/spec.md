# V1 spec: calorie tracker

Status: ready-for-agent

Terms follow `GLOSSARY.md`. Decisions are recorded in `docs/adr/` (ADR-0001 to ADR-0010); this spec does not override them.

## Problem Statement

I lift weights, track calories, and weigh myself, but no single app makes all three fast. MyFitnessPal makes workout logging tedious and buries weight tracking, so my lifts live in my phone's notes app, where I retype every exercise, scroll back to find last week's numbers, and get no history, PRs, or calorie burn. My food, training, and body weight are in separate places, so I can't see one honest picture of my day. Most calorie apps also make going over goal feel like failure, which discourages logging at all.

## Solution

A mobile-first, installable web app where **workouts and weight are as fast to log as food**. One home screen shows calories eaten, burned, and remaining with a progress ring, a weight trend, and big buttons to add food, start a workout, or weigh in. Workouts prefill from the last session so repeating a set is one tap, and they keep working with no signal in the gym. Burn estimates from lifting and cardio feed into the day's remaining calories. Motion makes each log feel rewarding without slowing anything down, and the app rewards consistency rather than deficits. The author and a few friends use it daily, and interviewers can try a seeded demo account.

## User Stories

### Accounts and onboarding

1. As a new user, I want to sign in with my Google account, so that I don't have to create or remember a password.
2. As a returning user, I want to stay signed in on my phone, so that I can open the app and log immediately.
3. As a user, I want to sign out, so that my data is protected on a shared device.
4. As a new user, I want a single onboarding screen for units, current weight, height, and calorie goal, so that I can start logging within a minute.
5. As a new user, I want my time zone detected automatically, so that my days line up with my real days without setup.
6. As a user, I want my onboarding weight to become my first weigh-in, so that my trend starts on day one.
7. As a user, I want to choose metric or imperial units, so that weights and distances appear in the units I think in.
8. As a user, I want to change my calorie goal at any time, so that I can adjust as my goals change.
9. As a user, I want past days to keep the calorie goal that applied on those days, so that changing my goal doesn't rewrite my history.
10. As a user, I want to set an optional daily protein target, so that I can track the macro that matters most for lifting.
11. As a user, I want to edit my height, units, and time zone in my profile, so that I can fix mistakes or move.
12. As a user, I want my data to be invisible to every other user, so that friends using the app can't see my food or weight.
13. As a user, I want to install the app to my phone's home screen, so that it opens like a native app.

### Demo

14. As an interviewer, I want to tap "Try demo" without signing in, so that I can evaluate the app in seconds.
15. As an interviewer, I want the demo to already contain about 60 days of realistic history, so that the dashboard, trend, history, and PRs look like real use.
16. As an interviewer, I want to log food and sets in the demo, so that I can feel the logging speed and animations.
17. As an interviewer, I want my demo to be isolated from other visitors, so that my actions aren't mixed with theirs.
18. As the operator, I want demo accounts deleted automatically after 24 hours, so that the database doesn't fill with throwaway data.

### Home dashboard

19. As a user, I want to see calories remaining as a large number on the home screen, so that I know at a glance how much I can still eat.
20. As a user, I want to see eaten, burned, and protein for today next to the remaining number, so that I understand where the number comes from.
21. As a user, I want a progress ring that fills as I eat and pulls back when I burn calories, so that my day is visible at a glance.
22. As a user, I want burned calories added to my remaining calories, so that workouts earn back food.
23. As a user, I want burn shown with "≈", so that I know it's an estimate.
24. As a user, I want going over my goal to show as "N over" with a second, soft-colored lap of the ring and no red, so that a big day doesn't feel like failure.
25. As a user, I want big "+ Food", "Start workout", and "Weigh in" buttons on home, so that every log starts with one tap.
26. As a user with a workout in progress, I want "Start workout" to become "Resume workout", so that I can get back to my session instantly.
27. As a user, I want a small weight trend chart on home, so that I see progress without opening another tab.
28. As a user, I want bottom tabs for Home, Diary, Workouts, Progress, and Profile, so that every area is one tap away.

### Motion and feel

29. As a user, I want the remaining number to count up or down smoothly in under 600 ms when it changes, so that each log feels responsive.
30. As a user, I want a floating "−430" or "+250" label to rise into the number when I log, so that I see what just changed.
31. As a user, I want a warm color pulse when I log food and a green pulse when I log activity, so that each kind of log feels distinct.
32. As a user, I want to keep logging while an animation is playing, so that motion never slows me down.
33. As a user logging several things quickly, I want the number to animate from where it is toward the newest value, so that animations never queue up or lag behind.
34. As a user, I want what I log to appear instantly before the server confirms, so that the app feels immediate.
35. As a user, I want a clear message and the change rolled back if a save fails, so that I never believe something saved when it didn't.
36. As a user with reduced motion turned on in my phone settings, I want numbers to change instantly and pulses to become simple color changes, so that the app is comfortable for me.
37. As a user, I want to delete or change things without "are you sure?" dialogs, with an undo option for a few seconds instead, so that I'm never slowed down by confirmations.

### Weight

38. As a user, I want to log my weight from home in two taps, so that weighing in is as quick as stepping on the scale.
39. As a user, I want a second weigh-in on the same day to replace the first, with a notice, so that each day has one clean data point.
40. As a user, I want to see my weigh-ins as faint dots with a smoothed trend line, so that daily water swings don't look like failure.
41. As a user, I want to see how my trend weight changed over the last 7 and 30 days, so that I know my real direction.
42. As a user, I want to edit or delete a past weigh-in, so that a typo doesn't distort my trend.
43. As a user, I want to log a weigh-in for a past date, so that I can catch up after forgetting.
44. As an imperial user, I want a weight like 225 lb to show as exactly 225 lb after saving, so that unit conversion never changes my numbers.

### Exercises

45. As a lifter, I want to pick exercises from a starter catalog with autocomplete, so that I don't type names every time.
46. As a lifter, I want to create my own exercise when it isn't in the catalog, so that unusual lifts are supported.
47. As a lifter, I want each exercise to be one consistent entity, so that "last session" and PRs always find the right history regardless of spelling.
48. As a lifter, I want exercises typed as weighted, bodyweight, or dumbbell, so that pull-ups and dumbbell presses are logged correctly.
49. As a lifter doing weighted pull-ups, I want to record added weight on a bodyweight exercise, so that progress there is tracked too.
50. As a lifter using dumbbells, I want weight to mean weight per hand, so that my numbers match how I think about them.

### Active workout

51. As a lifter, I want to start an empty workout or start from a template, so that I can train with or without a plan.
52. As a lifter, I want each set row prefilled with what I did for that set last session, so that repeating my numbers takes one tap.
53. As a lifter, I want to see last session's numbers in grey beside each set, so that I know what to beat.
54. As a lifter, I want to tap ✓ to log a prefilled set as-is, so that most sets take one tap.
55. As a lifter, I want to adjust reps and weight with +/− steppers or a numeric keypad, so that changes are fast and never open the full keyboard.
56. As a lifter, I want steppers to move in sensible increments for my units (±5 lb or ±2.5 kg), so that adjustments match real plates.
57. As a lifter, I want to mark a set as a warm-up, so that it doesn't count toward PRs or prefill my working sets.
58. As a lifter, I want warm-ups to prefill from last session's warm-ups, so that warm-up logging is fast too.
59. As a lifter, I want to add, remove, and reorder exercises and sets during a workout, so that I can adapt my session.
60. As a lifter, I want a rest timer to start automatically when I log a set, so that I don't need a separate timer app.
61. As a lifter, I want to set a default rest time per exercise, so that heavy compounds and accessories get appropriate rest.
62. As a lifter, I want my phone to vibrate when rest is over (where supported), so that I don't have to watch the screen.
63. As a lifter in a basement gym with no signal, I want logging sets to keep working offline, so that bad reception never interrupts my workout.
64. As a lifter, I want my in-progress workout to survive closing the tab or the phone restarting, so that I never lose sets.
65. As a lifter, I want a "Resume workout" bar on every tab while a workout is active, so that I can check something else and return.
66. As a lifter, I want my workout to sync to my account when I finish, retrying until it succeeds, so that finishing offline still saves everything.
67. As a lifter, I want to discard an unfinished workout only after confirming, so that I never lose a session by accident.
68. As a lifter who forgot to tap Finish, I want the workout closed automatically at my last set after about 3 hours of inactivity, so that I don't get a 9-hour session and a huge burn estimate.

### PRs and finishing

69. As a lifter, I want a small badge when a set I just logged is a PR, so that I notice progress without being interrupted.
70. As a lifter, I want PRs measured by best estimated one-rep max, so that both heavier weight and more reps count as progress.
71. As a lifter, I want a separate heaviest-weight badge, so that a new top weight is recognized even at low reps.
72. As a lifter, I want sets over 12 reps excluded from estimated one-rep max PRs, so that high-rep sets don't produce unrealistic estimates.
73. As a lifter doing bodyweight exercises, I want PRs measured by most reps, so that pull-up progress is recognized.
74. As a lifter, I want a finish screen summarizing duration, sets, PRs, and estimated burn, so that each session ends with a clear payoff.
75. As a lifter, I want workout duration measured from my first set to my last plus a small buffer, and editable before saving, so that the burn estimate is realistic.
76. As a lifter, I want my lifting burn added to today's burned calories, with the ring pulling back and a green pulse, so that workouts visibly earn food.

### Templates and history

77. As a lifter, I want to save a finished workout as a template, so that I can repeat my push day next week.
78. As a lifter, I want templates to store only exercises and set counts, not weights, so that weights always come from my latest session and never go stale.
79. As a lifter, I want to rename templates and reorder their exercises, so that they stay organized.
80. As a lifter, I want a workout history by date, so that I can look back at past sessions.
81. As a lifter, I want to edit or delete a past workout, so that typos are fixable.
82. As a lifter, I want PRs recalculated after I fix a past workout, so that a typo never leaves a fake PR behind.
83. As a lifter, I want to see "N workouts this week", so that I'm rewarded for consistency without a daily streak that punishes rest days.

### Cardio

84. As a user, I want to log cardio by choosing an activity, an intensity (light, moderate, hard), and a duration, so that I get a burn estimate in seconds.
85. As a user, I want to optionally add distance and see my pace, so that runs and rides carry useful detail.
86. As a user, I want burn calculated from my latest weigh-in on or before that day, so that the estimate reflects my body weight at the time.
87. As a user, I want burn estimates to exclude the calories I'd burn at rest anyway, so that my goal isn't double-counted.
88. As a user, I want to edit or delete a cardio session, so that mistakes are fixable.
89. As a user, I want to log cardio to a past date, so that I can catch up.

### Food

90. As a user, I want to search USDA foods, so that I can log most foods without entering nutrition by hand.
91. As a user, I want to choose a serving in grams or the food's household portions (like "1 cup") with a quantity, so that logging matches how I measure.
92. As a user, I want the app to remember the last serving I used for each food, so that re-logging my usual amount takes one tap.
93. As a user, I want to log food to breakfast, lunch, dinner, or snacks, so that my diary is organized by meal.
94. As a user, I want recent foods and favorite foods for one-tap re-logging, so that my regular meals take seconds.
95. As a user, I want to mark and unmark favorite foods, so that my shortcuts stay relevant.
96. As a user, I want to create custom foods, so that home-cooked meals and missing items can be logged.
97. As a user, I want to quick-add just a calorie number (with optional macros), so that I can log a restaurant meal I can only estimate.
98. As a user, I want each log to keep the calories and macros it had when I logged it, so that later changes to a food never rewrite my past totals.
99. As a user, I want protein, carbs, and fat for every food, so that I can see my macros in the diary.
100. As a user, I want to see protein against my target on home, so that I can hit it as a lifter.
101. As a user, I want to log food to a past date, so that I can enter yesterday's dinner this morning.
102. As a user, I want a 12:30 a.m. snack to count on the day I choose, so that late nights land on the right day.
103. As a user, I want to edit the serving of or delete a food log in my diary, so that mistakes are fixable.
104. As a user, I want logging food to fill the ring with a warm pulse and a "−N" label, so that food logging feels as good as workout logging.
105. As a user, I want food search to keep working when the USDA service is slow or rate-limited, with a clear message and my recents, favorites, and custom foods still available, so that I can always log.

### Streaks and celebrations

106. As a user, I want a streak counting days I logged anything (food, workout, cardio, or weigh-in), so that I'm rewarded for showing up.
107. As a user, I want one missed day per week forgiven, so that a single slip doesn't erase a long streak.
108. As a user, I want going over my calorie goal to never affect my streak, so that honest logging is always rewarded.
109. As a user, I want small celebrations for finished workouts, PRs, and streak milestones, so that consistency feels good.
110. As a user, I want celebrations to never block my next action, so that they never slow down logging.

## Implementation Decisions

### Architecture (ADR-0001)
- One deployable: a Spring Boot 3 / Java 21 application that also serves the built Angular PWA, so frontend and API share one origin. No CORS.
- Postgres with Spring Data JPA; schema managed by Flyway migrations.
- Angular with standalone components and signals for state. No NgRx.
- REST + JSON API, documented with OpenAPI.
- Hosted on Railway (app + Postgres). GitHub Actions runs all test layers on every push.

### Authentication and sessions (ADR-0002, ADR-0003)
- Google OAuth2/OIDC via Spring Security is the only login. No passwords are stored.
- Server sessions in Postgres via Spring Session, carried in an HttpOnly, Secure, SameSite cookie. CSRF protection enabled.
- A test-only login mechanism (enabled only in a test profile) replaces Google in automated tests.
- Demo: an unauthenticated "Try demo" action creates a demo user flagged with a creation time, seeds about 60 days of history via a seeder module, and starts a session. A scheduled job deletes demo users older than 24 hours along with all their data.

### Ownership
- Every user-owned row carries a user ID. Every read and write is scoped to the session's user; requests for another user's resources return not found.

### Time and dates (ADR-0008)
- Every entry stores `logged_at` (timestamptz) and `local_date` (date) supplied by the client. The server never derives a day from UTC.
- The profile stores an IANA time zone. Clients may submit any past local date.

### Units (ADR-0009)
- Storage is metric: body and lifting weights in kg with three decimal places, distance in km.
- The profile's display units drive conversion in the client. Stepper increments are ±5 lb or ±2.5 kg.

### Domain modules
- **Profile module:** profile fields plus calorie goal history `(calorie_goal, effective_from)`. Its interface answers "goal for local date D" (ADR-0010).
- **Weight module:** weigh-ins, unique per (user, local_date); saving a second same-day weigh-in replaces it and reports that it did. Answers "burn weight for date D" as the latest weigh-in on or before D.
- **Exercise catalog module:** a global seeded starter list plus user-owned exercises. Each exercise has a type (weighted, bodyweight, dumbbell) and an optional default rest time.
- **Workout module:** workouts (start, end, editable duration), ordered workout exercises, and sets (reps, weight in kg, added weight for bodyweight, warm-up flag). Finished workouts are submitted in one request. The finish endpoint is idempotent (client-generated workout ID) so sync retries never duplicate a workout. Answers "last session for exercise X" split into working and warm-up sets.
- **Template module:** templates hold ordered exercises with set counts only. Created from a finished workout; can be renamed and reordered.
- **Cardio module:** activities seeded with light/moderate/hard MET values from the Compendium of Physical Activities (source codes recorded in seed data). Sessions store activity, intensity, duration (required), and distance (optional).
- **Food module:**
  - Foods (kcal, protein, carbs, fat per 100 g; source USDA or custom) and food portions (name, grams).
  - Food logs store meal, local date, food reference (null for quick-add), serving (portion and quantity, or grams), and a snapshot of kcal and macros (ADR-0007).
  - Favorites, and the last serving per user per food.
- **USDA client:** behind a single interface (search, fetch details). The real implementation proxies FoodData Central with a server-side API key and handles rate limiting and timeouts; a fake implementation is used in tests. A USDA food is copied into our food table on first log.
- **Domain math module:** pure functions, used by the modules above. Defines:
  - net burn: `(MET − 1) × kg × hours`, with resistance-training MET 3.5 for lifting
  - e1RM (Epley, reps ≤ 12) and PR selection: best e1RM, heaviest weight, bodyweight most reps; working sets only
  - trend weight: EMA, α ≈ 0.1
  - streaks: any entry counts; one grace day per rolling 7 days
  - workout duration rules: first set → last set + buffer; auto-close after ~3 h of inactivity
  - unit conversion
- **Dashboard read model:** a single endpoint for a local date returns:
  - goal, eaten, burned, remaining (goal − eaten + burned), protein and its target
  - the trend summary, streak, weekly workout count, and whether that day has entries (the trend summary is served by `GET /api/weight-trend` instead: ADR-0018)
- **Derived data (ADR-0006):** PRs, trend weight, and streaks are computed from source data on read, never stored. Edits and deletes automatically update them.

### Frontend modules
- **Active workout store:** owns the in-progress workout, kept in browser storage and restored on load.
  - Computes set prefill from the last session it fetched when the workout started or the exercise was added.
  - Runs the rest timer, applies the duration and auto-close rules, and submits the finished workout with retry until acknowledged.
  - Depends on injectable storage, clock, and API so it can be tested in isolation. Offline support covers only this store (ADR-0004).
- **Optimistic update layer:** applies changes to local state immediately and rolls back with a message on failure. Deletes and edits offer an undo toast for about 5 seconds instead of confirmation; discarding an active workout is the only confirm dialog.
- **Motion primitives:**
  - animated number: eased, under 600 ms, retargets from its current value
  - progress ring: fill and pull-back, second soft lap when over goal
  - floating delta label, and color pulse (warm for food, green for activity)
  - all respect `prefers-reduced-motion`
  - Animation never gates state changes or input.
- **Screens:**
  - one-screen onboarding
  - Home: remaining number and ring; eaten, burned, and protein; + Food, Start/Resume workout, and Weigh in buttons; mini trend chart
  - Diary: by meal, full macros
  - Workouts: active workout, templates, history
  - Progress: trend chart, 7- and 30-day change
  - Profile
  - The bottom tab bar and the resume-workout bar are visible across tabs.

### Build order
Vertical slices, each polished (motion included) before it counts as done. Order and blockers live in the tickets.

## Testing Decisions

- **What makes a good test:** it exercises external behaviour through a public interface and asserts on outcomes a user or API client could observe. It does not assert on internal structure, private methods, ORM details, or component internals, so code can be refactored without rewriting tests.
- **Seam 1 — HTTP API (primary).** Spring Boot integration tests send real HTTP requests to the running application, backed by real Postgres via Testcontainers and the test-only login. They cover:
  - creating, editing, and deleting every entry type
  - local-date and goal-history rules
  - same-day weigh-in replacement
  - PR, trend, and streak results after edits
  - dashboard totals
  - idempotent workout finish
  - first-log copying of USDA foods
  - food log snapshots surviving food edits
  - demo creation and cleanup
  - cross-user isolation: one user's resources are never readable or writable by another

  **Exception: below HTTP, for a race.** When a case only happens under concurrency, an HTTP test catches it on some runs only. A Seam 1 test may then call the bean that decides the race directly, with the same Spring context and real Postgres, and set up the losing side every time. It still asserts on what's stored, not on internals. Keep the concurrent HTTP test alongside it (as a `@RepeatedTest`). First case: `ProfileInsertsIT` (ticket 27, ADR-0019).
- **Seam 2 — domain math.** Plain unit tests on the pure functions, focused on edge cases:
  - net burn, including the latest-weigh-in-on-or-before rule
  - Epley at the 12-rep boundary
  - PR selection with warm-ups, ties, and bodyweight exercises
  - trend weight with gaps between weigh-ins
  - streaks with grace days at week boundaries and across time zones
  - workout duration and auto-close
  - kg↔lb round trips (225 lb stays 225 lb)
- **Seam 3 — active workout store.** Frontend unit tests with fake storage, a fake clock, and a fake API:
  - prefill from last session (working vs warm-up)
  - rest timer start and expiry
  - restore after a simulated reload
  - auto-close after inactivity
  - editable duration
  - finish retrying until acknowledged without duplicating the workout
- **Seam 4 — Playwright end-to-end.** A real browser against the full app with test login and the fake USDA client. Three flows:
  - search and log a food, then re-log from recents
  - start a workout and log a prefilled set with one tap, then finish
  - weigh in from home

  The same tests also check the motion rules: input stays usable during animations, rapid repeated logs land on the correct final number, and reduced motion produces instant updates.
- **Test doubles:** only at system boundaries: Google sign-in (test login), USDA (fake client), and in Seam 3 browser storage, clock, and network.
- **Not covered by automated tests:** visual appearance of animations and Angular component internals; checked manually.
- **Prior art:** none. The repository has no code yet, and the first slice establishes all four test harnesses.

## Out of Scope

- Social features of any kind (friends, sharing, feeds, leaderboards)
- Barcode scanning
- TDEE or calorie-goal calculator
- Native mobile apps
- Wearable or health-platform sync
- Meal planning and recipes
- Push notifications
- Offline support beyond the active workout
- Email/password login and password reset
- Supersets, circuits, and set types beyond working and warm-up

## Further Notes

- Burn estimates are deliberately simple and labeled as estimates. Accuracy matters less than consistency and honesty.
- Implementation tickets live in `issues/` (01–24), each declaring its blockers.
