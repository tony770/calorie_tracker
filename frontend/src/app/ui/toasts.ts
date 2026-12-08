import { Injectable, signal } from '@angular/core';

/** How long a toast stays, and so how long undo is offered (spec: about 5 seconds). */
export const TOAST_VISIBLE_MS = 5000;

export interface Toast {
  /** New for every toast, so a replacing toast is drawn (and slides in) as a new one. */
  id: number;
  message: string;
}

/**
 * The one toast on screen (user story 37). Deletes and edits happen at once and offer undo here
 * instead of asking "are you sure?".
 */
@Injectable({ providedIn: 'root' })
export class Toasts {
  private readonly shown = signal<Toast | null>(null);
  readonly current = this.shown.asReadonly();
  private onUndo?: () => void;
  private timer?: ReturnType<typeof setTimeout>;
  private nextId = 0;

  show(message: string, onUndo: () => void): void {
    this.shown.set({ id: this.nextId++, message });
    this.onUndo = onUndo;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.hide(), TOAST_VISIBLE_MS);
  }

  /** Runs the shown toast's undo, at most once. Does nothing when no toast is shown. */
  undo(): void {
    const onUndo = this.onUndo;
    this.hide();
    onUndo?.();
  }

  private hide(): void {
    clearTimeout(this.timer);
    this.shown.set(null);
    this.onUndo = undefined;
  }
}
