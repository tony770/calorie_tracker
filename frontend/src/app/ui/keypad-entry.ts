/** A key on the on-screen keypad. */
export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'backspace';

export interface EntryRules {
  /** Digits allowed after the decimal point; 0 means whole numbers only. */
  decimals: number;
  /** The largest value that can be typed. */
  max: number;
}

/** The keypad display's text after pressing `key`. A key that would break the rules does nothing. */
export function pressKey(entry: string, key: Key, rules: EntryRules): string {
  if (key === 'backspace') return entry.slice(0, -1);
  if (key === '.') {
    if (rules.decimals === 0 || entry.includes('.')) return entry;
    return (entry || '0') + '.';
  }
  const [, fraction] = entry.split('.');
  if (fraction !== undefined && fraction.length >= rules.decimals) return entry;
  const next = entry === '0' ? key : entry + key;
  return Number(next) > rules.max ? entry : next;
}
