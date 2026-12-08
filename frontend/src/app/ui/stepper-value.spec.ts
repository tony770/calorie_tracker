import { stepValue } from './stepper-value';

const reps = { step: 1, min: 0, max: 99 };
const pounds = { step: 5, min: 0, max: 1000 };
const kilograms = { step: 2.5, min: 0, max: 500 };

/** One tap on a +/− stepper (user stories 55, 56). */
describe('stepValue', () => {
  it('adds one step on +', () => {
    expect(stepValue(100, 1, pounds)).toBe(105);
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

  it('handles decimal steps correctly', () => {
    expect(stepValue(0.1, 1, { step: 0.1, min: 0, max: 1 })).toBe(0.2);
    expect(stepValue(0.2, 1, { step: 0.1, min: 0, max: 1 })).toBe(0.3);
  });
});
