import { Component, computed, input } from '@angular/core';
import { formatKcal } from './kcal-format';
import { tweened } from './tweened';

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
  protected readonly shown = computed(() => formatKcal(this.onScreen()));
  protected readonly label = computed(() => formatKcal(this.value()));
}
