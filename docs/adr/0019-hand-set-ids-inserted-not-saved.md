# ADR-0019: A row whose id is set by hand is created with a plain insert, not `save()`

Status: accepted (2026-12-13; ticket 27)

## Context
A profile's primary key is the user id (`profiles.user_id`), set by the code rather than generated. Onboarding created it with `existsById`, then `ProfileRepository.saveAndFlush(new Profile(userId, …))`, and caught a primary-key violation as "already onboarded" (409).

That catch did not always fire. Spring Data's `save()` decides between insert (`persist`) and update (`merge`) by whether the entity's id is null. A hand-set id is never null, so `save()` always merges. `merge` reads the row first: if a racing submit's profile has already committed, it updates that row instead of inserting, and there is no key violation. Two submits at once could both get 201, the second silently overwriting the first. CI caught it on a slower runner (ticket 27). The same trap waits for any future table keyed by the user id or another natural key.

## Decision
- **Create such a row with one SQL statement:** `INSERT … ON CONFLICT (<key>) DO NOTHING` through `JdbcClient`, and read the row count. 1 means this call created it; 0 means it already existed, which the caller turns into its own answer (onboarding: 409). For profiles, this is `ProfileInserts.insertIfAbsent`.
- **No check before the insert.** The insert is the check. A concurrent insert of the same key waits for the other transaction and then inserts nothing, so exactly one caller wins with no gap between reading and writing.
- **JPA stays for reading and editing** an existing row (`findById`, then change the managed entity). The entity has no constructor for a new row, so it can't be passed to `save()` by mistake.
- This is the refuse-on-conflict sibling of the upserts in `CalorieGoals` (ADR-0010) and `WeighIns` (ADR-0017), which replace on conflict instead.

## Alternatives considered
- **Make the entity implement `Persistable` with `isNew()`**, so `save()` persists. It keeps JPA for creation, but relies on getting `isNew()` right on every entity, and still needs the existence check plus a caught `DataIntegrityViolationException` that marks the transaction for rollback.
- **Call `EntityManager.persist` directly.** It fails correctly on a duplicate, but only as an exception at flush, which must be caught and translated. That's the same error-driven flow that broke here, just with a different trigger.
- **Lock or `SELECT … FOR UPDATE` before writing.** It can't lock a row that doesn't exist yet, so it doesn't close a gap where the row is created.
- **Keep the existing code and only make the test less sensitive.** That hides a real double success.

## Consequences
- Creating a profile is raw SQL: a new column on `profiles` must be added to `ProfileInserts` as well as to the entity, and nothing checks that automatically. A `NOT NULL` column without a default fails loudly at insert; a nullable one would be silently left empty.
- A losing submit never raises a database error, so its transaction ends cleanly on the 409 and writes nothing else.
- Future tables keyed by a hand-set id (e.g. one row per user) should follow this from the start.
