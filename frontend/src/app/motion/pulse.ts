import { Directive, ElementRef, inject } from '@angular/core';
import { LogKind } from './log-kind';
import { Motion } from './motion';
import { EASE_OUT, PULSE_MS } from './timing';

/** The pulse tint token for each kind of log (styles.css, ADR-0012). */
const TINT: Record<LogKind, string> = {
  food: '--color-food-tint',
  activity: '--color-activity-tint',
};

/**
 * A color pulse: the element's background flashes warm for food or green for activity, then fades
 * (user story 31). With reduced motion it is a plain color change, held briefly with no fade
 * (ADR-0013). A new pulse replaces one still playing. Nothing waits for it.
 *
 * `<div appPulse #pulse="pulse">` … `pulse.pulse('food')`
 */
@Directive({ selector: '[appPulse]', exportAs: 'pulse' })
export class Pulse {
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  private readonly motion = inject(Motion);
  private playing?: Animation;

  pulse(kind: LogKind): void {
    const tint = getComputedStyle(this.element).getPropertyValue(TINT[kind]).trim();
    const reduced = this.motion.reduced();
    this.playing?.cancel();
    this.playing = this.element.animate(
      reduced
        ? // Two identical frames: the color appears, holds, and goes, with no fade between.
          [{ backgroundColor: tint }, { backgroundColor: tint }]
        : [{ backgroundColor: tint }, { backgroundColor: 'transparent' }],
      { duration: PULSE_MS, easing: reduced ? 'linear' : EASE_OUT },
    );
  }
}
