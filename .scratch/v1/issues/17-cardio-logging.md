# 17: Cardio logging

**What to build:** The user logs cardio by choosing an activity, an intensity (light, moderate, hard), and a duration, optionally adding distance to see pace. Net burn uses the activity's MET for that intensity and the burn weight for that date, and is added to the day's burned with the home animation. Sessions can be edited, deleted, and logged to past dates. See spec: Cardio module; user stories 84–89. ADR-0005.

**Blocked by:** 13 (Duration, lifting burn, and finish screen)

**Status:** ready-for-agent

- [ ] Activities are seeded with light/moderate/hard MET values from the Compendium of Physical Activities, recording source codes
- [ ] Duration is required; distance is optional and shows pace in the user's units
- [ ] Net burn reuses the domain burn function and burn weight rule
- [ ] Dashboard burned includes cardio; home animates with green pulse and "+N"
- [ ] Edit, delete with undo, and past local dates are supported
- [ ] Integration tests: burn uses the weigh-in on or before the date; isolation
