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
