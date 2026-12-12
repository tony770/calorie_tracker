import {
  cmToFeetInches,
  feetInchesToCm,
  formatWeight,
  formatWeightChange,
  fromStoredKg,
  toStoredKg,
} from './units';

/** Pure unit conversion (ADR-0009): storage is metric, the user sees and types their display units. */
describe('Body weight units', () => {
  it('stores 225 lb as 102.058 kg and shows it as 225 lb again', () => {
    const kg = toStoredKg(225, 'imperial');

    expect(kg).toBe(102.058);
    expect(fromStoredKg(kg, 'imperial')).toBe(225);
  });

  /** Every value typable at 0.1 precision, so a regression can't hide between spot checks. */
  function typableWeights(from: number, to: number): number[] {
    const tenths: number[] = [];
    for (let t = from * 10; t <= to * 10; t++) tenths.push(t / 10);
    return tenths;
  }

  it('shows every typed pound value unchanged after saving', () => {
    const changed = typableWeights(50, 700).filter(
      (lb) => fromStoredKg(toStoredKg(lb, 'imperial'), 'imperial') !== lb,
    );

    expect(changed).toEqual([]);
  });

  it('shows every typed kilogram value unchanged after saving', () => {
    const changed = typableWeights(20, 320).filter(
      (kg) => fromStoredKg(toStoredKg(kg, 'metric'), 'metric') !== kg,
    );

    expect(changed).toEqual([]);
  });
});

describe('Height units', () => {
  it('stores 5\'11" as 180.3 cm and shows it as 5\'11" again', () => {
    const cm = feetInchesToCm({ feet: 5, inches: 11 });

    expect(cm).toBe(180.3);
    expect(cmToFeetInches(cm)).toEqual({ feet: 5, inches: 11 });
  });

  it('shows every whole-inch height from 3 ft to 8 ft unchanged after saving', () => {
    const changed: string[] = [];
    for (let total = 36; total <= 96; total++) {
      const typed = { feet: Math.floor(total / 12), inches: total % 12 };
      const shown = cmToFeetInches(feetInchesToCm(typed));
      if (shown.feet !== typed.feet || shown.inches !== typed.inches) changed.push(`${total} in`);
    }

    expect(changed).toEqual([]);
  });

  it('rounds a metric height to whole inches without ever showing 12 inches', () => {
    // 182.6 cm is 71.89 in: it must read 6'0", not 5'12".
    expect(cmToFeetInches(182.6)).toEqual({ feet: 6, inches: 0 });
  });
});

describe('formatWeight', () => {
  it("shows a stored weight in the user's units, with the unit", () => {
    expect(formatWeight(102.058, 'imperial')).toBe('225 lb');
    expect(formatWeight(80.25, 'metric')).toBe('80.3 kg');
  });
});

describe('formatWeightChange', () => {
  it("signs a change in the user's units, with a true minus", () => {
    expect(formatWeightChange(-0.6, 'imperial')).toBe('−1.3 lb');
    expect(formatWeightChange(0.4, 'metric')).toBe('+0.4 kg');
  });

  it('shows a change too small to read as no change, unsigned', () => {
    expect(formatWeightChange(0.02, 'metric')).toBe('0 kg');
    expect(formatWeightChange(-0.04, 'metric')).toBe('0 kg');
  });
});
