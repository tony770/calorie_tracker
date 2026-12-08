import { pressKey } from './keypad-entry';

const weight = { decimals: 1, max: 999 };
const reps = { decimals: 0, max: 99 };

/** Typing a number on the on-screen keypad (user story 55): what the display shows after each key. */
describe('pressKey', () => {
  it('appends digits', () => {
    expect(pressKey('8', '2', weight)).toBe('82');
  });

  it('deletes the last character with backspace, and does nothing when empty', () => {
    expect(pressKey('82.5', 'backspace', weight)).toBe('82.');
    expect(pressKey('', 'backspace', weight)).toBe('');
  });

  it('replaces a lone leading zero instead of typing "05"', () => {
    expect(pressKey('0', '5', reps)).toBe('5');
    expect(pressKey('0', '0', reps)).toBe('0');
  });

  it('allows one decimal point, starting "0." when typed first', () => {
    expect(pressKey('82', '.', weight)).toBe('82.');
    expect(pressKey('82.', '.', weight)).toBe('82.');
    expect(pressKey('', '.', weight)).toBe('0.');
    expect(pressKey('0', '.', weight)).toBe('0.');
  });

  it('ignores the decimal point for whole numbers', () => {
    expect(pressKey('8', '.', reps)).toBe('8');
  });

  it('stops at the allowed digits after the point', () => {
    expect(pressKey('82.5', '2', weight)).toBe('82.5');
  });

  it('ignores a digit that would go past the maximum', () => {
    expect(pressKey('99', '1', reps)).toBe('99');
    expect(pressKey('9', '9', reps)).toBe('99');
  });
});
