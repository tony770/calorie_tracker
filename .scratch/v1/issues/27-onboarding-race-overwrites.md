# 27: Onboarding submitted twice at once can succeed twice

**What to fix:** Two onboarding submits from the same user at the same moment (a double tap, or two tabs) must create the profile once: one `201`, every other submit `409`, nothing overwritten. Today, a submit that starts before the first one commits can finish after it and get `201` too, silently overwriting the profile. See ticket 04 (onboarding and profile), commit 5e44549.

**Blocked by:** none

**Status:** resolved

- [x] Reproduce: `OnboardingApiIT.submittingOnboardingTwiceAtOnceOnboardsOnceAndConflictsTheRest` fails locally when repeated
- [x] Creating the profile is a single insert that does nothing if one exists (no read-then-write gap), and onboarding answers `409` when it inserted nothing
- [x] An integration test shows a second create for the same user changes nothing and reports it
- [x] The concurrent onboarding test passes reliably (repeated locally, and in CI)
- [x] The decision is recorded: ADR-0019

Out of scope: the calorie goal and weigh-in writes. They are upserts by design (ADR-0010, ADR-0017), and once the profile insert decides the winner, the losing request rolls back before reaching them.

## Comments

**2026-12-13, found by CI.** The CI run for 91765c3 (run 49138673069) failed in Seam 1 with:

```
OnboardingApiIT.submittingOnboardingTwiceAtOnceOnboardsOnceAndConflictsTheRest:134
Expecting actual:
  [201 CREATED, 409 CONFLICT, 409 CONFLICT, 201 CREATED]
to contain only once:
  [201 CREATED]
```

With Railway's "Wait for CI", that skipped the deploy of ticket 08. It passed on the rerun (1e677dd) and was deployed from the dashboard.

**Cause.** `OnboardingController.onboard` checks `existsById`, then calls `saveAndFlush(new Profile(userId, …))`. `Profile`'s id is assigned by hand (it is the user id), so Spring Data's `save` can't tell it is new and calls `merge`, not `persist`. `merge` selects the row first: if another submit's profile has already committed, it **updates** that row instead of inserting, so there is no primary-key violation and no `409`. The `DataIntegrityViolationException` catch only fires when the two transactions overlap at the insert. The 2-core CI runner spreads the four requests out more than a laptop does, which is why it shows up there. The weigh-in count assertion still passes because the weigh-in write is an upsert.

**Impact.** Small for users: a double tap sends the same form twice, so the overwrite writes the same values. The cost is an intermittently red CI, which blocks deploys.

**2026-12-13, on resolving.** Built in commits 38cb21f (the concurrent test repeated 20 times: red, 2 of 20 runs got two 201s), c0b0bbf (`ProfileInserts.insertIfAbsent` and `ProfileInsertsIT`, the codebase's first test below the HTTP seam), and ad2f15e (onboarding uses it; `Profile` loses its constructor). The repeated test then passed 80 of 80 runs locally. Recorded as ADR-0019. Notes for later tickets:

- **Creating a row whose id is set by hand** (one row per user, or any natural key): use `INSERT … ON CONFLICT DO NOTHING` and the row count, not `save()`, which merges and can overwrite (ADR-0019).
- **A new column on `profiles`** must go into `ProfileInserts` as well as the `Profile` entity.
- **Concurrency tests** that depend on timing are `@RepeatedTest`; one run proves little.
