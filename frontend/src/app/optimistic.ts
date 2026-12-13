import { Injectable, inject } from '@angular/core';
import { Toasts } from './ui/toasts';

/** One change to local state and the request that saves it. */
export interface OptimisticChange<R> {
  /** Changes local state at once, before the server answers (user story 34). */
  apply(): void;
  /** Takes back exactly what `apply` did, if the save fails (user story 35). */
  revert(): void;
  /** Saves the change. A rejected promise means it didn't save. */
  send(): Promise<R>;
  /**
   * Shown when the save fails, such as "Couldn't save your weigh-in"; or worded from the error, when
   * a refusal (such as a 409) means something other than "try again".
   */
  failureMessage: string | ((error: unknown) => string);
  /**
   * Once saved, what the undo toast says and the change that takes this one back (user story 37),
   * built from the server's answer: undoing a new weigh-in needs the id the server gave it. Omit
   * for changes that offer no undo, such as an undo itself.
   */
  undo?: (saved: R) => { message: string; change: OptimisticChange<unknown> };
}

/**
 * The optimistic update layer (spec: Optimistic update layer). Features describe a change as
 * apply / revert / send (and optionally its undo); this runs it so the UI never waits for the server
 * and never keeps showing a change that didn't save.
 *
 * `revert` undoes only this change, rather than restoring a snapshot of the state from before it, so
 * a failure can't wipe out another change made while this one was on its way.
 */
@Injectable({ providedIn: 'root' })
export class Optimistic {
  private readonly toasts = inject(Toasts);

  /**
   * Applies the change, then saves it; once saved, offers its undo. Resolves to the server's answer,
   * or undefined if the save failed (by then the change is reverted and the user told).
   */
  async run<R>(change: OptimisticChange<R>): Promise<R | undefined> {
    change.apply();
    let saved: R;
    try {
      saved = await change.send();
    } catch (error) {
      change.revert();
      const { failureMessage } = change;
      this.toasts.fail(typeof failureMessage === 'string' ? failureMessage : failureMessage(error));
      return undefined;
    }
    if (change.undo) {
      const { message, change: inverse } = change.undo(saved);
      // Undo is a change like any other: instant, and put back with a message if it fails.
      this.toasts.show(message, () => void this.run(inverse));
    }
    return saved;
  }
}
