import { formatDelta } from './delta-label';

/** The text of the floating label that rises into remaining (user story 30). */
describe('formatDelta', () => {
  it('shows food eaten with a true minus sign', () => {
    expect(formatDelta(-430)).toBe('−430');
  });

  it('shows calories burned with a plus sign', () => {
    expect(formatDelta(250)).toBe('+250');
  });

  it('groups thousands and rounds to whole kcal', () => {
    expect(formatDelta(-1234.6)).toBe('−1,235');
  });
});
