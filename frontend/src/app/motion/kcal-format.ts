const wholeNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** Calories as people read them: whole, with thousands grouped ("1,570"). Never shows "-0". */
export function formatKcal(kcal: number): string {
  return wholeNumber.format(Math.round(kcal) || 0);
}
