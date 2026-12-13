# ADR-0020: Global and own exercises in one table, one name per exercise ignoring case

Status: accepted (2026-12-13, ticket 09)

## Context
The exercise catalog has two kinds of exercise: a global starter list everyone sees, seeded by migration, and exercises a user creates for themselves (user stories 45, 46). Sets will reference exercises by id, so "last session" and PRs find the right history whatever the spelling (story 47). That only holds if a user can't end up with "Bench press" and "bench press" as two exercises. Every other resource so far belongs to exactly one user.

## Decision
- **One `exercises` table.** A global exercise has `owner_id` null; an own exercise has its creator's id. Reads by id return a global exercise or one of the user's own; another user's own is 404, as for every user-owned resource (user story 12).
- **Global exercises are read-only through the API.** Changing or deleting one is **403**, not 404: everyone can already see it, so "forbidden" reveals nothing. They change only by migration.
- **One exercise per name, ignoring case and extra spaces.** Names are stored trimmed with single spaces. Two partial unique indexes on `lower(name)` (one over global rows, one per owner over own rows) refuse duplicates within each group, even from requests that race. An own exercise named like a global one is refused by the service with a check before the write. That check can't race, since global rows change only by migration. A duplicate is **409**. Two users may each have an own exercise with the same name.
- **The client holds the whole catalog** (`GET /api/exercises`, global and own, by name) and searches it on the device (`matchExercises`). The picker never offers "Create" for a name the server would refuse.

## Alternatives considered
- **Copy the global list into each user's rows on sign-up.** Every exercise would be plainly owned, but a later fix or addition to the starter list would have to reach every user's copy, and nothing would mark a row as starter versus user-made.
- **Two tables (global and own).** Sets would need two nullable references, or a union view, to point at "an exercise".
- **Server-side search (`?q=`).** It would scale past a few thousand exercises, but every keystroke would wait on the network, and the picker would stop working offline (ADR-0004). The catalog is about 40 global exercises plus a user's own.

## Consequences
- The first rows any user can read but no user owns. The isolation contract still covers own exercises (`ExerciseIsolationIT`); "global exercises are visible to all" is its own test in `ExerciseApiIT`.
- A migration that adds a global exercise named like someone's own exercise still succeeds: the global index only covers global rows. That user then sees two exercises with that name, theirs marked "yours".
- Deleting an own exercise is possible today. Once sets reference exercises (ticket 10), that delete has to be refused or handled.
- Creating an exercise offers no undo toast, unlike a new weigh-in: it takes nothing away and changes no number on screen, and in the picker it is picked at once. An edit offers undo (ADR-0016).
- Creating an exercise needs the network. The rest of the catalog works offline once loaded.
