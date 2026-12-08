import { ringLaps } from './ring-laps';

/** How full the progress ring is, from the day's calorie goal and remaining (GLOSSARY.md). */
describe('ringLaps', () => {
  it('fills the first lap by the share of the goal used', () => {
    // 2000 goal, 500 eaten, nothing burned: 1500 remaining, a quarter used.
    expect(ringLaps(2000, 1500)).toEqual({ firstLap: 0.25, secondLap: 0, over: 0 });
  });

  it('pulls back to empty, never below, when burned is more than eaten', () => {
    // 300 eaten, 450 burned: 2150 remaining.
    expect(ringLaps(2000, 2150)).toEqual({ firstLap: 0, secondLap: 0, over: 0 });
  });

  it('draws a second lap and reports "N over" when over goal', () => {
    // 2300 eaten on a 2000 goal: 300 over, a 15% second lap.
    expect(ringLaps(2000, -300)).toEqual({ firstLap: 1, secondLap: 0.15, over: 300 });
  });

  it('is exactly one full lap, and not over, at the goal', () => {
    expect(ringLaps(2000, 0)).toEqual({ firstLap: 1, secondLap: 0, over: 0 });
  });

  it('stops the second lap at full on a day more than double the goal', () => {
    expect(ringLaps(2000, -2600)).toEqual({ firstLap: 1, secondLap: 1, over: 2600 });
  });

  it('draws an empty ring, not broken shapes, when there is no goal', () => {
    // Onboarding requires a goal, but a 0 must never reach the SVG as NaN.
    expect(ringLaps(0, -300)).toEqual({ firstLap: 0, secondLap: 0, over: 300 });
  });
});
