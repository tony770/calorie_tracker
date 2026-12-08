import {
  Component,
  Directive,
  ElementRef,
  afterNextRender,
  inject,
  output,
  signal,
} from '@angular/core';
import { LogKind } from './log-kind';
import { Motion } from './motion';
import { DELTA_MS, EASE_OUT } from './timing';

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** "−430" for food eaten, "+250" for burned (activity). Uses a true minus sign (U+2212). */
export function formatDelta(kcal: number): string {
  const rounded = Math.round(kcal);
  return (rounded < 0 ? '−' : '+') + format.format(Math.abs(rounded));
}

/** Rises from below the number into it and fades, once, then says it is done. */
@Directive({ selector: '[appRise]' })
class Rise {
  readonly done = output<void>();

  constructor() {
    const element: HTMLElement = inject(ElementRef).nativeElement;
    afterNextRender(() => {
      element
        .animate(
          [
            // Settles in below the caption, then fades as it rises through it into the number.
            // Each segment has its own easing, so the whole timeline runs at a steady rate.
            { opacity: 0, transform: 'translateY(3.6em) scale(0.9)', easing: EASE_OUT },
            { opacity: 1, transform: 'translateY(3em) scale(1)', offset: 0.35, easing: 'ease-in' },
            { opacity: 0, transform: 'translateY(0.2em) scale(1.1)' },
          ],
          { duration: DELTA_MS },
        )
        .finished.then(
          () => this.done.emit(),
          () => this.done.emit(),
        );
    });
  }
}

interface Label {
  id: number;
  text: string;
  kind: LogKind;
}

/**
 * Floating "−430" / "+250" labels that rise into a number (user story 30). Place it inside a
 * `position: relative` element that wraps the number (`ProgressRing` has a slot for it), and call
 * `show()` when a log lands. Labels never take taps; several can float at once. With reduced motion no label appears (ADR-0013).
 */
@Component({
  selector: 'app-delta-labels',
  imports: [Rise],
  styleUrl: './delta-label.css',
  template: `
    @for (label of labels(); track label.id) {
      <span class="label numeric" [class]="label.kind" appRise (done)="remove(label.id)">{{
        label.text
      }}</span>
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class DeltaLabels {
  private readonly motion = inject(Motion);
  private nextId = 0;
  protected readonly labels = signal<Label[]>([]);

  show(kcal: number, kind: LogKind): void {
    if (this.motion.reduced() || Math.round(kcal) === 0) return;
    const label = { id: this.nextId++, text: formatDelta(kcal), kind };
    this.labels.update((labels) => [...labels, label]);
  }

  protected remove(id: number): void {
    this.labels.update((labels) => labels.filter((label) => label.id !== id));
  }
}
