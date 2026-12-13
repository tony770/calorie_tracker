# 09: Exercise catalog

**What to build:** Users find exercises from a seeded starter catalog with an autocomplete picker, and create their own when one is missing. Each exercise has a type (weighted, bodyweight, dumbbell) and an optional default rest time. See spec: Exercise catalog module; user stories 45–50.

**Blocked by:** 03 (Sign in with Google), 05 (Design system and motion basics)

**Status:** resolved

- [x] A global starter catalog of common exercises is seeded by migration, each with a type
- [x] Users can create exercises visible only to themselves
- [x] Autocomplete picker searches global and own exercises and offers "create new" when nothing matches
- [x] Exercise type and default rest time can be set when creating and edited later for own exercises
- [x] Integration tests: own exercises are isolated between users; global exercises are visible to all

## Comments

**2026-12-13, on resolving.** Built in commits 9b4ef2e to dc3c3bc; decisions in ADR-0020. The developer chose to have every slice written. Notes for later tickets:

- **API:** `GET /api/exercises` lists global and own, by name: `[{ id, name, type, defaultRestSeconds, custom }]`. `POST` creates an own exercise (201, or 409 for a taken name); `GET/PUT/DELETE /{id}` act on own ones (404 for another user's; 403 for a global one).
- **Frontend:** `Exercises` store (whole catalog on the device), `matchExercises` (pure, own spec), `ExercisePicker` (`pickable` emits `picked`, also after a create once the id is back), `ExerciseSheet` (form only). The Workouts tab shows the picker in browse mode until ticket 10.
- **Not done here (review findings left as is):**
  - The exercise type is a `String` in Java, a union in TypeScript; a Java enum would name it.
  - The API says `custom`, the code and SQL say "own"; one word would read better.
  - Renaming an own exercise was added beyond the ticket (same id, so history holds).
- **For ticket 10:** see the note added there.
