# 13: Duration, lifting burn, and finish screen

**What to build:** Finishing a workout shows a finish screen with duration (first set → last set + buffer, editable before saving), set count, and estimated burn. Abandoned workouts auto-close at the last set after about 3 hours of inactivity. Lifting net burn uses the burn weight for that date and is added to the day's burned, with the home ring pulling back and a green pulse. See spec: Domain math module, Dashboard read model; user stories 22, 23, 68, 74–76, 86, 87. ADR-0005, ADR-0010.

**Blocked by:** 07 (Quick weigh-in), 10 (Log a workout)

**Status:** ready-for-agent

- [ ] Pure domain function for net burn: (MET − 1) × kg × hours, with resistance-training MET 3.5
- [ ] Burn weight is the latest weigh-in on or before the workout's local date
- [ ] Duration rule: first set to last set plus a buffer; editable on the finish screen before saving
- [ ] Auto-close after ~3 h of no activity, ending at the last set
- [ ] Finish screen shows duration, sets, and "≈ N kcal"
- [ ] Dashboard burned includes lifting burn; remaining increases accordingly
- [ ] Home animates the change with ring pull-back, green pulse, and "+N" label
- [ ] Domain unit tests: net burn, burn weight lookup, duration buffer, auto-close boundary
- [ ] Seam 3 test: auto-close with a fake clock
