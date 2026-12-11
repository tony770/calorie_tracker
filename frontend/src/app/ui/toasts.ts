import { Injectable, signal } from '@angular/core';

/** How long a toast stays, and so how long undo is offered (spec: about 5 seconds). */
export const TOAST_VISIBLE_MS = 5000;

export interface Toast {
  /** New for every toast, so a replacing toast is drawn (and slides in) as a new one. */
  id: number;
  message: string;
  /** `failure`: a change didn't save and was rolled back (user story 35). */
  kind: 'info' | 'failure';
  /** Whether the toast has an Undo button. */
  undoable: boolean;
}

/**
 * The one toast on screen. Deletes and edits happen at once and offer undo here instead of asking
 * "are you sure?" (user story 37); a change that fails to save says so here (user story 35).
 */
@Injectable({ providedIn: 'root' })
export class Toasts {
  private readonly shown = signal<Toast | null>(null);
  readonly current = this.shown.asReadonly();
  private onUndo?: () => void;
  private timer?: ReturnType<typeof setTimeout>;
  private nextId = 0;

  /** A change that happened, with Undo. */
  show(message: string, onUndo: () => void): void {
    this.display({ id: this.nextId++, message, kind: 'info', undoable: true }, onUndo);
  }

  /** A change that didn't save, without Undo: there is nothing left to undo. */
  fail(message: string): void {
    this.display({ id: this.nextId++, message, kind: 'failure', undoable: false });
  }

  /** Runs the shown toast's undo, at most once. Does nothing when no toast is shown. */
  undo(): void {
    const onUndo = this.onUndo;
    this.hide();
    onUndo?.();
  }

  private display(toast: Toast, onUndo?: () => void): void {
    this.shown.set(toast);
    this.onUndo = onUndo;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.hide(), TOAST_VISIBLE_MS);
  }

  private hide(): void {
    clearTimeout(this.timer);
    this.shown.set(null);
    this.onUndo = undefined;
  }
}
