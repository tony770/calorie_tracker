import { localDate } from './device';

/** The local date is the calendar day in the user's time zone, never the UTC day (ADR-0008). */
describe('localDate', () => {
  it('is still the 4th at 22:30 in New York, though UTC has reached the 5th', () => {
    expect(localDate(new Date('2026-12-05T03:30:00Z'), 'America/New_York')).toBe('2026-12-04');
  });

  it('is already the 5th at 09:00 in Tokyo, though UTC is still on the 4th', () => {
    expect(localDate(new Date('2026-12-05T00:00:00Z'), 'Asia/Tokyo')).toBe('2026-12-05');
    expect(localDate(new Date('2026-12-04T14:59:00Z'), 'Asia/Tokyo')).toBe('2026-12-04');
  });
});
