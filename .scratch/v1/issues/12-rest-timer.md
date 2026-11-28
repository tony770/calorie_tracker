# 12: Rest timer

**What to build:** Logging a set automatically starts a rest timer shown in the workout and resume bar, using the exercise's default rest time (2:00 if unset). The phone vibrates when rest ends where supported. See spec: Active workout store; user stories 60–62.

**Blocked by:** 10 (Log a workout)

**Status:** ready-for-agent

- [ ] Logging a set starts or restarts the rest timer
- [ ] Duration uses the exercise's default rest time, falling back to 2:00
- [ ] The timer is visible in the active workout and the resume bar on other tabs
- [ ] The timer can be skipped or extended
- [ ] Device vibrates on expiry when the Vibration API is supported; no error otherwise
- [ ] The timer stays correct after a reload (based on timestamps, not ticking state)
- [ ] Seam 3 tests with a fake clock: start, restart on next set, expiry, reload mid-rest
