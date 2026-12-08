/**
 * Motion timing: the single source for every duration and the easing curve (ADR-0013).
 * Motion is driven from TypeScript, so these are not CSS variables.
 */

/** The animated number and the progress ring. The spec's limit is 600 ms. */
export const NUMBER_MS = 500;
/** The floating "−430" / "+250" label. */
export const DELTA_MS = 600;
/** A color pulse; with reduced motion, how long the plain color change is held. */
export const PULSE_MS = 450;
/** The toast sliding in. */
export const TOAST_MS = 200;

/** Fast start, gentle stop. `t` and the result run from 0 to 1. */
export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

/** The same curve as `easeOutCubic`, for the Web Animations API. */
export const EASE_OUT = 'cubic-bezier(0.33, 1, 0.68, 1)';
