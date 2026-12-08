import { Component, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet';
export type ButtonSize = 'regular' | 'large';

/**
 * The app's button styles on a native `<button>` or `<a>`, which keeps the browser's own focus,
 * keyboard and disabled behavior.
 *
 * `<button appButton variant="primary" size="large">+ Food</button>`
 */
@Component({
  selector: 'button[appButton], a[appButton]',
  template: '<ng-content />',
  styleUrl: './button.css',
  host: {
    '[class]': "'button ' + variant() + ' ' + size()",
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('regular');
}
