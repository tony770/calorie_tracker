import { Injectable, computed, signal } from '@angular/core';

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * The one place that knows whether to animate (ADR-0013). Reads the phone's reduced-motion
 * setting and follows it live. `override` forces it either way, for the playground and tests.
 */
@Injectable({ providedIn: 'root' })
export class Motion {
  private readonly media = window.matchMedia?.(REDUCE_QUERY);
  private readonly system = signal(this.media?.matches ?? false);

  /** `true` or `false` forces reduced motion on or off; `null` follows the device. */
  readonly override = signal<boolean | null>(null);
  readonly reduced = computed(() => this.override() ?? this.system());

  constructor() {
    this.media?.addEventListener('change', (event) => this.system.set(event.matches));
  }

  /** Milliseconds on the animation clock. */
  now(): number {
    return performance.now();
  }
}
