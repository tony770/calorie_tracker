import { NUMBER_MS, easeOutCubic } from './timing';

/**
 * A value that glides to its target (ADR-0013). It holds no timer: the caller asks "what is on
 * screen at time `now`?" each frame, so tests drive it with plain numbers.
 */
export class Tween {
  private from: number;
  private to: number;
  private startedAt = 0;

  constructor(
    initial: number,
    private readonly durationMs = NUMBER_MS,
  ) {
    this.from = initial;
    this.to = initial;
  }

  /** The value being animated towards; the real, current state. */
  get target(): number {
    return this.to;
  }

  /** Animate to `target`, starting from whatever is on screen at `now`. */
  retarget(target: number, now: number): void {
    this.from = this.valueAt(now);
    this.to = target;
    this.startedAt = now;
  }

  /** Show `target` immediately, with no animation (reduced motion). */
  jumpTo(target: number): void {
    this.from = target;
    this.to = target;
  }

  valueAt(now: number): number {
    const progress = Math.min(1, Math.max(0, (now - this.startedAt) / this.durationMs));
    if (progress === 1) return this.to;
    return this.from + (this.to - this.from) * easeOutCubic(progress);
  }
}
