import { Component, computed, input } from '@angular/core';
import { ringLaps } from './ring-laps';
import { tweened } from './tweened';

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/**
 * The day's progress ring with remaining in the middle (user stories 21, 24, 29). It fills as food
 * is eaten and pulls back as activity adds to burned; over goal it draws a soft second lap and shows
 * "N over", never red (ADR-0012). The ring and number glide together from one tweened value.
 *
 * Content placed inside it sits over the number, which is where delta labels go:
 * `<app-progress-ring [goal]="g" [remaining]="r"><app-delta-labels /></app-progress-ring>`
 */
@Component({
  selector: 'app-progress-ring',
  styleUrl: './progress-ring.css',
  template: `
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle class="track" cx="60" cy="60" r="52" />
      @if (laps().firstLap > 0) {
        <circle
          class="lap first"
          cx="60"
          cy="60"
          r="52"
          pathLength="1"
          [attr.stroke-dasharray]="laps().firstLap + ' 1'"
        />
      }
      @if (laps().secondLap > 0) {
        <circle
          class="lap second"
          cx="60"
          cy="60"
          r="52"
          pathLength="1"
          [attr.stroke-dasharray]="laps().secondLap + ' 1'"
        />
      }
    </svg>
    <div class="center" aria-hidden="true">
      <span class="amount numeric" [class.over]="isOver()">{{ amount() }}</span>
      <span class="caption" [class.over]="isOver()">{{ isOver() ? 'over' : 'remaining' }}</span>
      <ng-content />
    </div>
    <span class="visually-hidden">{{ label() }}</span>
  `,
})
export class ProgressRing {
  readonly goal = input.required<number>();
  readonly remaining = input.required<number>();

  private readonly onScreen = tweened(this.remaining);
  protected readonly laps = computed(() => ringLaps(this.goal(), this.onScreen()));
  protected readonly isOver = computed(() => Math.round(this.onScreen()) < 0);
  protected readonly amount = computed(() => format.format(Math.abs(Math.round(this.onScreen()))));

  /** The real values, not the animated ones. */
  protected readonly label = computed(() => {
    const { over } = ringLaps(this.goal(), this.remaining());
    return over > 0
      ? `${format.format(over)} over`
      : `${format.format(this.remaining())} of ${format.format(this.goal())} remaining`;
  });
}
