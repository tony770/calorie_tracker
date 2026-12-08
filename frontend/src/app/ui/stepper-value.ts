export interface StepRules {
  /** How much one tap changes the value: 1 rep, 5 lb, 2.5 kg (ADR-0009). */
  step: number;
  min: number;
  max: number;
}

/** The value after one tap on + (`direction` 1) or − (`direction` -1). Stays within min and max. */
export function stepValue(value: number, direction: 1 | -1, rules: StepRules): number {
  // Round away float noise (in JavaScript 0.1 + 0.2 is 0.30000000000000004), keeping as many
  // decimal places as the step or the value has, so 182.5 lb + 5 stays 187.5, not 188.
  const places = Math.max(decimalPlaces(rules.step), decimalPlaces(value));
  const next = Number((value + direction * rules.step).toFixed(places));
  return Math.min(rules.max, Math.max(rules.min, next));
}

function decimalPlaces(n: number): number {
  return String(n).split('.')[1]?.length ?? 0;
}
