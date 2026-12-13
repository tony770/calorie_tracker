/** A local date `days` days later (or earlier, if negative); computed in UTC so no zone shifts it. */
export function addDays(localDate: string, days: number): string {
  return new Date(Date.parse(`${localDate}T00:00:00Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** A local date (YYYY-MM-DD, ADR-0008) as a person reads it: "today" or "Dec 9". */
export function formatLocalDate(localDate: string, today: string): string {
  if (localDate === today) return 'today';
  // Read at UTC midnight and formatted in UTC, so the device's zone can't shift the day.
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${localDate}T00:00:00Z`));
}
