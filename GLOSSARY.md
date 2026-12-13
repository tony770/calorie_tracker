# Glossary

Domain terms for the calorie tracker. Use these words in code, issues, and tests; avoid the listed synonyms.

## Time

- **Local date**: the calendar day an entry belongs to, in the user's time zone, set by the client. All daily totals, streaks, and history group by local date. Every entry also stores `logged_at` (exact instant, `timestamptz`). _Avoid: "day" meaning a UTC date._
- **Today**: the current local date for the user. Users may log to a past local date.

## Profile and goals

- **Profile**: a user's display units, height, time zone, and optional protein target. The calorie goal is kept separately, as a history.
- **Onboarding**: the one screen a new user fills in before using the app (units, weight, height, calorie goal, optional protein target, time zone). It creates the profile, the first calorie goal (effective from today) and the first weigh-in. A user is **onboarded** once their profile exists.
- **Calorie goal**: target kcal for a local date. Stored as a history (`calorie_goal`, `effective_from`); each day uses the goal effective on that date.
- **Protein target**: optional daily protein goal in grams.
- **Display units**: `metric` or `imperial`. Storage is always metric (see ADR-0009).

## Food

- **Food**: a nutrition record in our own `foods` table (kcal, protein, carbs, fat per 100 g, plus portions). Sourced from USDA, custom, or quick-add.
- **USDA food**: a food copied from USDA FoodData Central the first time any user logs it. _Avoid: "product", "item"._
- **Custom food**: a food a user creates by hand.
- **Quick-add**: a food log with just kcal (and optional macros), no food record.
- **Portion**: a named unit for a food (e.g. "1 cup", "1 large"), with its gram weight. Grams are always available.
- **Serving**: portion × quantity chosen when logging.
- **Food log**: one logged serving, assigned to a meal and local date. Stores a snapshot of its kcal and macros at log time (ADR-0007).
- **Meal**: one of `breakfast`, `lunch`, `dinner`, `snacks`.
- **Recent food** / **Favorite food**: shortcuts for one-tap re-log, remembering the last serving used.
- **Diary**: the food logs for a local date, grouped by meal.

## Workouts

- **Exercise**: a movement in the catalog (global starter list or user-created). Sets reference exercises by ID. _Avoid: "lift" as a data term._
- **Exercise type**: `weighted`, `bodyweight` (reps, optional added weight), or `dumbbell` (weight is per hand).
- **Workout**: one lifting session: ordered exercises, each with sets. Has a start, end, and duration.
- **Active workout**: a workout in progress. Lives in browser storage until finished, then syncs (ADR-0004).
- **Set**: reps × weight for one exercise in a workout. Either a **working set** or a **warm-up set**.
- **Warm-up set**: excluded from PRs and from working-set prefill.
- **Last session**: the most recent finished workout containing a given exercise. Its set N prefills set N of the same kind now.
- **Template**: a saved list of exercises with set counts (never weights). Created via "save as template" from a finished workout.
- **Rest timer**: countdown started automatically when a set is logged; default 2:00, per-exercise override.
- **e1RM**: estimated one-rep max, Epley: `weight × (1 + reps/30)`. Only for sets with reps ≤ 12.
- **PR**: a set that beats all prior working sets of that exercise on e1RM (primary) or on heaviest weight (secondary badge). For bodyweight exercises, most reps. Always derived by query, never stored (ADR-0006).

## Cardio and burn

- **Cardio session**: cardio activity + intensity + duration (required) + distance (optional, for pace).
- **Cardio activity**: the kind of cardio, such as running or cycling, each with MET values per intensity. _Avoid: bare "activity" for this; that word means the kind of log (see Activity)._
- **Intensity**: `light`, `moderate`, `hard`; selects a MET value per cardio activity from the Compendium of Physical Activities.
- **MET**: metabolic equivalent of a task.
- **Net burn**: `(MET − 1) × body weight kg × hours`. Subtracting 1 removes resting energy already in the calorie goal (ADR-0005). _Avoid: "calories burned" meaning gross MET._
- **Lifting burn**: net burn for a workout using resistance-training MET ≈ 3.5.
- **Workout duration**: first set to last set plus a buffer, editable before saving. Auto-closed after ~3 h of no activity.
- **Burn weight**: the latest weigh-in on or before the workout's or cardio session's local date.
- **Activity**: a workout or cardio session, as a kind of log: it adds to burned. Food logs and activity are told apart by color and sign (warm "−430" for food, green "+250" for activity).

## Weight

- **Weigh-in**: one body-weight reading per local date; a second one that day replaces the first.
- **Trend weight**: exponential moving average of weigh-ins, α = 0.1 per day: after a gap of n days a weigh-in pulls the trend 1 − 0.9ⁿ of the way (ADR-0018). The trend line is the primary signal; raw weigh-ins are faint dots. Derived on read, never stored (ADR-0006).
- **Trend change**: how far the trend weight moved over the last 7 or 30 days, as of a local date; none until there is a weigh-in that far back. Shown signed and in neutral ink: a direction, never good or bad.

## Dashboard

- **Eaten**: sum of food log kcal for today.
- **Burned**: sum of net burn for today (displayed with "≈").
- **Remaining**: `calorie goal − eaten + burned`.
- **Over goal**: remaining < 0. Shown neutrally as "N over" with a second ring lap in a soft color; never red.

## Engagement

- **Streak**: consecutive local dates with at least one logged entry (food, workout, cardio, or weigh-in).
- **Grace day**: one missed day per rolling week that does not break a streak.
- **Weekly workouts**: count of workouts this week, shown instead of a daily workout streak.
- **Celebration**: a small non-blocking animation for a finished workout, a PR, or a streak milestone.

## Accounts

- **User**: a person who has signed in with Google, identified by Google's stable account id (`sub`), never by email. Every user-owned row carries the user's id; another user's resource is reported as not found.
- **Session**: the server-side record of a signed-in browser, kept in Postgres and identified by an HttpOnly cookie (ADR-0002). Signing out deletes it.
- **Test login**: a test-profile-only endpoint that signs a test in as a user without Google. Never available in production.

- **Demo account**: a throwaway account created per "Try demo" click, seeded with ~60 days of history, deleted after 24 h.
