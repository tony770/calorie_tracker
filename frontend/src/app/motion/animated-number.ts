import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { Motion } from './motion';
import { Tween } from './tween';

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/**
 * A number that counts to its new value (ADR-0013). `value` is the real state and is never
 * delayed; only the digits drawn on screen glide. Screen readers get the real value at once.
 */
@Component({
  selector: 'app-animated-number',
  template: `<span class="numeric" aria-hidden="true">{{ shown() }}</span
    ><span class="visually-hidden">{{ label() }}</span>`,
})
export class AnimatedNumber {
  readonly value = input.required<number>();

  private readonly motion = inject(Motion);
  private tween?: Tween;
  private frame = 0;
  protected readonly shown = signal('');
  protected readonly label = signal('');

  constructor() {
    effect(() => {
      const target = this.value();
      const reduced = this.motion.reduced();
      untracked(() => this.show(target, reduced));
    });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
  }

  private show(target: number, reduced: boolean): void {
    this.label.set(format.format(target));
    if (!this.tween) {
      this.tween = new Tween(target);
    } else if (reduced) {
      this.tween.jumpTo(target);
    } else if (target !== this.tween.target) {
      this.tween.retarget(target, this.motion.now());
    }
    this.draw();
  }

  /** Draws the current frame and asks for the next until the tween lands. */
  private readonly draw = (): void => {
    cancelAnimationFrame(this.frame);
    const tween = this.tween!;
    const value = tween.valueAt(this.motion.now());
    this.shown.set(format.format(Math.round(value)));
    if (value !== tween.target) this.frame = requestAnimationFrame(this.draw);
  };
}
