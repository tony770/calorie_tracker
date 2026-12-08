import { Component, input, model } from '@angular/core';
import { Button } from './button';
import { stepValue } from './stepper-value';

/**
 * A +/− stepper for reps and weight (user stories 55, 56).
 *
 * `<app-stepper label="Reps" [step]="1" [min]="0" [max]="99" [(value)]="reps" />`
 */
@Component({
  selector: 'app-stepper',
  imports: [Button],
  styleUrl: './stepper.css',
  template: `
    <button
      type="button"
      appButton
      [attr.aria-label]="'Decrease ' + label().toLowerCase()"
      [disabled]="value() <= min()"
      (click)="change(-1)"
    >
      −
    </button>
    <output class="value numeric" [attr.aria-label]="label()">{{ value() }}</output>
    <button
      type="button"
      appButton
      [attr.aria-label]="'Increase ' + label().toLowerCase()"
      [disabled]="value() >= max()"
      (click)="change(1)"
    >
      +
    </button>
  `,
})
export class Stepper {
  /** What the number is, for screen readers: "Reps", "Weight". */
  readonly label = input.required<string>();
  readonly step = input(1);
  readonly min = input(0);
  readonly max = input(9999);
  readonly value = model(0);

  protected change(direction: 1 | -1): void {
    this.value.set(
      stepValue(this.value(), direction, { step: this.step(), min: this.min(), max: this.max() }),
    );
  }
}
