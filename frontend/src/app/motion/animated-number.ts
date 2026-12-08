import { Component, computed, input } from '@angular/core';
import { tweened } from './tweened';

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

  private readonly onScreen = tweened(this.value);
  protected readonly shown = computed(() => format.format(Math.round(this.onScreen())));
  protected readonly label = computed(() => format.format(this.value()));
}
