import { stepValue } from './stepper-value';

const reps = { step: 1, min: 0, max: 99 };
const pounds = { step: 5, min: 0, max: 1000 };
const kilograms = { step: 2.5, min: 0, max: 500 };

/** One tap on a +/− stepper (user stories 55, 56). */
describe('stepValue', () => {
  it('adds one step on +', () => {
    expect(stepValue(100, 1, pounds)).toBe(105);
  });

  it('takes one step off on −', () => {
    expect(stepValue(105, -1, pounds)).toBe(100);
  });

  it('stops at max when a step would go past it', () => {
    expect(stepValue(98, 1, { step: 5, min: 0, max: 100 })).toBe(100);
  });

  it('does not exceed max on +', () => {
    expect(stepValue(99, 1, reps)).toBe(99);
  });

  it('does not go below min on -', () => {
    expect(stepValue(0, -1, reps)).toBe(0);
  });

  it('lands exactly on 85 after two 2.5 kg steps', () => {
    expect(stepValue(stepValue(80, 1, kilograms), 1, kilograms)).toBe(85);
  });

  it('shows 0.3, not 0.30000000000000004, after 0.2 + 0.1', () => {
    expect(stepValue(0.1, 1, { step: 0.1, min: 0, max: 1 })).toBe(0.2);
    expect(stepValue(0.2, 1, { step: 0.1, min: 0, max: 1 })).toBe(0.3);
  });

  it('keeps a typed half pound when stepping by 5', () => {
    // 182.5 lb typed on the keypad must not become 188 (ADR-0009: numbers never change by themselves).
    expect(stepValue(182.5, 1, pounds)).toBe(187.5);
  });
});
