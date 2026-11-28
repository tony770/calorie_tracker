# 09: Exercise catalog

**What to build:** Users find exercises from a seeded starter catalog with an autocomplete picker, and create their own when one is missing. Each exercise has a type (weighted, bodyweight, dumbbell) and an optional default rest time. See spec: Exercise catalog module; user stories 45–50.

**Blocked by:** 03 (Sign in with Google), 05 (Design system and motion basics)

**Status:** ready-for-agent

- [ ] A global starter catalog of common exercises is seeded by migration, each with a type
- [ ] Users can create exercises visible only to themselves
- [ ] Autocomplete picker searches global and own exercises and offers "create new" when nothing matches
- [ ] Exercise type and default rest time can be set when creating and edited later for own exercises
- [ ] Integration tests: own exercises are isolated between users; global exercises are visible to all
