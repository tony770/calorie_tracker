export interface StepRules {
  /** How much one tap changes the value: 1 rep, 5 lb, 2.5 kg (ADR-0009). */
  step: number;
  min: number;
  max: number;
}

/** The value after one tap on + (`direction` 1) or − (`direction` -1). Stays within min and max. */
export function stepValue(value: number, direction: 1 | -1, rules: StepRules): number {
  // Round to the step's decimal places: in JavaScript 0.1 + 0.2 is 0.30000000000000004.
  const places = String(rules.step).split('.')[1]?.length ?? 0;
  const next = Number((value + direction * rules.step).toFixed(places));
  return Math.min(rules.max, Math.max(rules.min, next));
}
