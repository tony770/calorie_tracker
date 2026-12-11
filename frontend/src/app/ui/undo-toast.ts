import { Component, Directive, ElementRef, afterNextRender, computed, inject } from '@angular/core';
import { Motion } from '../motion/motion';
import { EASE_OUT, TOAST_MS } from '../motion/timing';
import { Toasts } from './toasts';

/** Slides its element up into place once; nothing with reduced motion (ADR-0013). */
@Directive({ selector: '[appSlideIn]' })
class SlideIn {
  constructor() {
    const element: HTMLElement = inject(ElementRef).nativeElement;
    const motion = inject(Motion);
    afterNextRender(() => {
      if (motion.reduced()) return;
      element.animate(
        [
          { opacity: 0, transform: 'translateY(1rem)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: TOAST_MS, easing: EASE_OUT },
      );
    });
  }
}

/**
 * Shows the current toast from `Toasts` above the tab bar, with its Undo button if it has one. Place
 * it once in the app shell. The host is a live region that is always present, so screen readers
 * announce each new message, failures included.
 */
@Component({
  selector: 'app-undo-toast',
  imports: [SlideIn],
  styleUrl: './undo-toast.css',
  template: `
    @for (toast of shown(); track toast.id) {
      <div
        class="toast"
        [class.failure]="toast.kind === 'failure'"
        appSlideIn
        [attr.data-testid]="toast.kind === 'failure' ? 'failure-toast' : 'undo-toast'"
      >
        <span class="message">{{ toast.message }}</span>
        @if (toast.undoable) {
          <button type="button" class="undo" (click)="toasts.undo()">Undo</button>
        }
      </div>
    }
  `,
  host: { role: 'status' },
})
export class UndoToast {
  protected readonly toasts = inject(Toasts);
  /** Zero or one toast, as a list so a replacing toast is a new element. */
  protected readonly shown = computed(() => {
    const toast = this.toasts.current();
    return toast ? [toast] : [];
  });
}
