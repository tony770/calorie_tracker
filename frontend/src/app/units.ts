/**
 * Unit conversion for display (ADR-0009). The server stores body weight in kg with three decimal places
 * and height in cm with one; the user sees and types their display units. Conversion happens only here.
 */
export type DisplayUnits = 'metric' | 'imperial';

/** Exact, by definition of the international pound and inch. */
const KG_PER_LB = 0.45359237;
const CM_PER_INCH = 2.54;

/** An imperial height as typed and shown: whole inches, always 0–11. */
export interface FeetInches {
  feet: number;
  inches: number;
}

/** A typed body weight, in the user's units, as the kg value the server stores. */
export function toStoredKg(weight: number, units: DisplayUnits): number {
  const kg = units === 'imperial' ? weight * KG_PER_LB : weight;
  return round(kg, 3);
}

/** A stored kg value in the user's units, rounded to the 0.1 they can type. */
export function fromStoredKg(kg: number, units: DisplayUnits): number {
  const weight = units === 'imperial' ? kg / KG_PER_LB : kg;
  return round(weight, 1);
}

/** A stored kg value as the user reads it: "225 lb", "80.3 kg". */
export function formatWeight(kg: number, units: DisplayUnits): string {
  return `${fromStoredKg(kg, units)} ${weightUnit(units)}`;
}

/** The unit body weight is shown and typed in. */
export function weightUnit(units: DisplayUnits): 'kg' | 'lb' {
  return units === 'imperial' ? 'lb' : 'kg';
}

/** A typed imperial height as the cm value the server stores (one decimal place). */
export function feetInchesToCm({ feet, inches }: FeetInches): number {
  return round((feet * 12 + inches) * CM_PER_INCH, 1);
}

/** A stored cm height in feet and whole inches. */
export function cmToFeetInches(cm: number): FeetInches {
  // Round the total first, so 71.9 in becomes 6'0" rather than 5'12".
  const totalInches = Math.round(cm / CM_PER_INCH);
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 };
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * A change in stored kg as the user reads it, signed: "−1.3 lb", "+0.4 kg", or "0 kg" when it
 * rounds to nothing. A true minus sign (U+2212), as on the ring.
 */
export function formatWeightChange(kg: number, units: DisplayUnits): string {
  const change = fromStoredKg(Math.abs(kg), units);
  if (change === 0) return `0 ${weightUnit(units)}`;
  return `${kg < 0 ? '−' : '+'}${change} ${weightUnit(units)}`;
}
