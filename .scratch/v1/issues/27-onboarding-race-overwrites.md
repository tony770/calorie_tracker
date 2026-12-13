# 27: Onboarding submitted twice at once can succeed twice

**What to fix:** Two onboarding submits from the same user at the same moment (a double tap, or two tabs) must create the profile once: one `201`, every other submit `409`, nothing overwritten. Today, a submit that starts before the first one commits can finish after it and get `201` too, silently overwriting the profile. See ticket 04 (onboarding and profile), commit 5e44549.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] Reproduce: `OnboardingApiIT.submittingOnboardingTwiceAtOnceOnboardsOnceAndConflictsTheRest` fails locally when repeated
- [ ] Creating the profile is a single insert that does nothing if one exists (no read-then-write gap), and onboarding answers `409` when it inserted nothing
- [ ] An integration test shows a second create for the same user changes nothing and reports it
- [ ] The concurrent onboarding test passes reliably (repeated locally, and in CI)
- [ ] The decision is recorded (new ADR or an amendment; see the plan)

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
