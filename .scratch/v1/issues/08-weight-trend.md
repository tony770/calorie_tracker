# 08: Weight trend

**What to build:** The Progress tab shows weigh-ins as faint dots with a smoothed trend line and the 7- and 30-day trend change; home shows a mini trend chart. Users can edit or delete past weigh-ins and the trend updates. Trend weight is derived on read, never stored. See spec: Weight module, Domain math module, Derived data; user stories 27, 40–42. ADR-0006.

**Blocked by:** 07 (Quick weigh-in)

**Status:** resolved

- [x] Trend weight is an exponential moving average with α ≈ 0.1, computed by a pure domain function
- [x] Progress tab chart: raw weigh-ins as faint dots, trend as the primary line, in the user's units
- [x] 7-day and 30-day trend change are shown
- [x] Home shows a mini trend chart
- [x] Past weigh-ins can be edited and deleted (with undo); the trend reflects the change
- [x] Domain unit tests: EMA with gaps between weigh-ins, single weigh-in, empty history
- [x] Integration test: editing a weigh-in changes the returned trend

## Comments

**2026-12-12, on resolving.** Built in commits 495bb0b to e12dac9; decisions in ADR-0018. The developer chose to have every slice written. Notes for later tickets:

- **API:** `GET /api/weight-trend?localDate=…` returns `{ points: [{ id, localDate, weightKg, trendKg }], change7Kg, change30Kg }`, oldest first. The dashboard read model has no trend summary (ADR-0018).
- **Trend math** is `TrendWeight` in `domain/math`: per-day α (1 − 0.9ⁿ after a gap), full precision inside, stored-kg rounding out.
- **Store:** `WeighIns` now has `edit()`, `delete()`, `trend()`, `trendFailed()` and `isSaved()`. Every send goes through `sendThenRefreshTrend()`, so the line follows each saved change; only the newest trend answer is kept.
- **Chart:** `TrendChart` (`full` or `mini`) draws `trendChartGeometry`, which is pure and has its own spec. Weight is drawn in ink: no meaning color.
- **Home** leads with the trend; the latest weigh-in is the smaller line under the mini chart, since it changes before the server answers. The card leads to Progress and sits below the three actions so they stay above the fold.
- **The weigh-in sheet** has an `editing` mode used by Progress: same stepper and keypad, the date fixed.
- **Follow-ups, not done here:**
  - A shared profile store: Progress is the third screen fetching `/api/profile` for units (see ticket 07).
  - Motion on the trend line when the server's answer reshapes it.
  - Review smells left as is: `WeighIns.TrendPoint` repeats `TrendWeight.Point` with an id and is matched by position; Home's `trendCaption` and Progress's `summary` share a guard; the sheet's two modes may want two components.
- **Flaky, not from this ticket:** `OnboardingApiIT.submittingOnboardingTwiceAtOnceOnboardsOnceAndConflictsTheRest` failed 2 of 4 runs here (two 201s for concurrent onboarding).
- **E2E against `ng serve`:** `playground.spec.ts` fails there by design; it checks the production build.
