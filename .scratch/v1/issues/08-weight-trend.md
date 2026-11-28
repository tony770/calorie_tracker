# 08: Weight trend

**What to build:** The Progress tab shows weigh-ins as faint dots with a smoothed trend line and the 7- and 30-day trend change; home shows a mini trend chart. Users can edit or delete past weigh-ins and the trend updates. Trend weight is derived on read, never stored. See spec: Weight module, Domain math module, Derived data; user stories 27, 40–42. ADR-0006.

**Blocked by:** 07 (Quick weigh-in)

**Status:** ready-for-agent

- [ ] Trend weight is an exponential moving average with α ≈ 0.1, computed by a pure domain function
- [ ] Progress tab chart: raw weigh-ins as faint dots, trend as the primary line, in the user's units
- [ ] 7-day and 30-day trend change are shown
- [ ] Home shows a mini trend chart
- [ ] Past weigh-ins can be edited and deleted (with undo); the trend reflects the change
- [ ] Domain unit tests: EMA with gaps between weigh-ins, single weigh-in, empty history
- [ ] Integration test: editing a weigh-in changes the returned trend
