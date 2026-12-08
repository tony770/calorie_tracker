import { DestroyRef, Signal, effect, inject, signal, untracked } from '@angular/core';
import { Motion } from './motion';
import { Tween } from './tween';

/**
 * The on-screen copy of a value (ADR-0013). When `source` changes, the returned signal glides to
 * it frame by frame, retargeting from wherever it is; with reduced motion it jumps. `source` itself
 * is never delayed. The first value shows without animating.
 *
 * Call from a component's constructor or field initializer. `source` is first read in an effect,
 * so it may be a required input.
 */
export function tweened(source: () => number): Signal<number> {
  const motion = inject(Motion);
  const shown = signal(0);
  let tween: Tween | undefined;
  let frame = 0;

  const draw = (): void => {
    const value = tween!.valueAt(motion.now());
    shown.set(value);
    frame = value === tween!.target ? 0 : requestAnimationFrame(draw);
  };

  effect(() => {
    const target = source();
    const reduced = motion.reduced();
    untracked(() => {
      if (!tween) tween = new Tween(target);
      else if (reduced) tween.jumpTo(target);
      else if (target !== tween.target) tween.retarget(target, motion.now());
      cancelAnimationFrame(frame);
      draw();
    });
  });
  inject(DestroyRef).onDestroy(() => cancelAnimationFrame(frame));

  return shown.asReadonly();
}
