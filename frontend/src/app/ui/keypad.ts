import { Component, input, model } from '@angular/core';
import { Key, pressKey } from './keypad-entry';

const ROWS: Key[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'backspace'],
];

/**
 * An on-screen number pad (user story 55). It has no `<input>`, so the phone's full keyboard never
 * opens. `entry` is the typed text, such as "82." while typing; the parent converts it to a number.
 *
 * `<app-keypad label="Weight" unit="kg" [decimals]="1" [max]="500" [(entry)]="weight" />`
 */
@Component({
  selector: 'app-keypad',
  styleUrl: './keypad.css',
  template: `
    <output class="display numeric" [attr.aria-label]="label()" aria-live="polite">
      <span class="digits">{{ entry() || '0' }}</span>
      @if (unit()) {
        <span class="unit">{{ unit() }}</span>
      }
    </output>
    <div class="keys" role="group" [attr.aria-label]="label() + ' keypad'">
      @for (row of rows; track $index) {
        @for (key of row; track key) {
          @if (key === '.' && decimals() === 0) {
            <span></span>
          } @else {
            <button
              type="button"
              class="key"
              [attr.aria-label]="key === 'backspace' ? 'Backspace' : null"
              (click)="press(key)"
            >
              {{ key === 'backspace' ? '⌫' : key }}
            </button>
          }
        }
      }
    </div>
  `,
})
export class Keypad {
  /** What the number is, for screen readers: "Weight", "Reps". */
  readonly label = input.required<string>();
  readonly unit = input('');
  readonly decimals = input(0);
  readonly max = input(9999);
  readonly entry = model('');

  protected readonly rows = ROWS;

  protected press(key: Key): void {
    this.entry.set(pressKey(this.entry(), key, { decimals: this.decimals(), max: this.max() }));
  }
}
