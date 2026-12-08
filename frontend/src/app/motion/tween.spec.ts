import { Tween } from './tween';

/**
 * The animated number's math (ADR-0013). Time is a plain number of milliseconds, so each test is
 * its own fake clock.
 */
describe('Tween', () => {
  it('lands exactly on the new value within 600 ms of a change', () => {
    const tween = new Tween(2000);

    tween.retarget(1570, 0);

    expect(tween.valueAt(599)).toBe(1570);
  });

  it('counts smoothly, fast at first then gently', () => {
    const tween = new Tween(2000);

    tween.retarget(1570, 0);

    expect(tween.valueAt(0)).toBe(2000);
    // Halfway in time, ease-out cubic has covered 1 − 0.5³ = 87.5% of the 430: 2000 − 376.25.
    expect(tween.valueAt(250)).toBeCloseTo(1623.75);
  });

  it('retargets from the value on screen when changed mid-animation', () => {
    const tween = new Tween(2000);
    tween.retarget(1570, 0);
    const onScreen = tween.valueAt(250);

    tween.retarget(1320, 250);

    // No jump back to 2000 or ahead to 1570: it continues from where it is.
    expect(tween.valueAt(250)).toBe(onScreen);
    // And it gets a fresh 500 ms from the change, so it is still moving at 600 ms…
    expect(tween.valueAt(600)).toBeGreaterThan(1320);
    // …and lands on the newest value, never queuing the old one.
    expect(tween.valueAt(750)).toBe(1320);
  });

  it('lands on the last value after many rapid changes', () => {
    const tween = new Tween(2000);

    for (let i = 1; i <= 5; i++) tween.retarget(2000 - i * 100, i * 50);

    expect(tween.valueAt(250 + 500)).toBe(1500);
  });

  it('jumps straight to the new value when motion is reduced', () => {
    const tween = new Tween(2000);
    tween.retarget(1570, 0);

    tween.jumpTo(1320);

    expect(tween.valueAt(100)).toBe(1320);
  });

  it('counts up as well as down', () => {
    const tween = new Tween(1500);

    tween.retarget(1750, 0);

    expect(tween.valueAt(100)).toBeGreaterThan(1500);
    expect(tween.valueAt(100)).toBeLessThan(1750);
    expect(tween.valueAt(500)).toBe(1750);
  });
});
