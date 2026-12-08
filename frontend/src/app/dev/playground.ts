import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { AnimatedNumber } from '../motion/animated-number';
import { DeltaLabels } from '../motion/delta-label';
import { LogKind } from '../motion/log-kind';
import { Motion } from '../motion/motion';
import { ProgressRing } from '../motion/progress-ring';
import { Pulse } from '../motion/pulse';
import { Button } from '../ui/button';
import { Keypad } from '../ui/keypad';
import { Stepper } from '../ui/stepper';
import { TabBar } from '../ui/tab-bar';
import { Toasts } from '../ui/toasts';
import { UndoToast } from '../ui/undo-toast';

type MotionSetting = 'device' | 'reduced' | 'full';

const GOAL = 2000;

/**
 * Dev-only page showing every design-system and motion primitive (ticket 05). Started by main.ts at
 * /playground in dev builds; production builds do not contain it.
 */
@Component({
  // It takes the app's place at startup, so it mounts on index.html's <app-root>.
  selector: 'app-root',
  imports: [
    AnimatedNumber,
    Button,
    DeltaLabels,
    Keypad,
    ProgressRing,
    Pulse,
    Stepper,
    TabBar,
    UndoToast,
  ],
  styleUrl: './playground.css',
  templateUrl: './playground.html',
  host: { 'data-testid': 'playground' },
})
export class Playground {
  private readonly motion = inject(Motion);
  private readonly toasts = inject(Toasts);
  private readonly deltas = viewChild.required(DeltaLabels);
  private readonly pulse = viewChild.required(Pulse);

  protected readonly goal = GOAL;
  protected readonly eaten = signal(0);
  protected readonly burned = signal(0);
  /** The real value, updated at once; only what is drawn animates. */
  protected readonly remaining = computed(() => GOAL - this.eaten() + this.burned());

  protected readonly motionSetting = signal<MotionSetting>('device');
  protected readonly deviceReduced = computed(
    () => this.motion.override() === null && this.motion.reduced(),
  );

  protected readonly counter = signal(1234);
  protected readonly reps = signal(8);
  protected readonly kilograms = signal(80);
  protected readonly weightEntry = signal('');

  protected readonly foods = signal(['Oatmeal', 'Chicken and rice', 'Greek yogurt']);

  protected setMotion(setting: MotionSetting): void {
    this.motionSetting.set(setting);
    this.motion.override.set(setting === 'device' ? null : setting === 'reduced');
  }

  protected eat(kcal: number): void {
    this.eaten.update((eaten) => eaten + kcal);
    this.feedback(-kcal, 'food');
  }

  protected burn(kcal: number): void {
    this.burned.update((burned) => burned + kcal);
    this.feedback(kcal, 'activity');
  }

  /** Five food logs, 80 ms apart: faster than the animation, so each one retargets. */
  protected eatQuickly(): void {
    for (let i = 0; i < 5; i++) setTimeout(() => this.eat(120), i * 80);
  }

  protected reset(): void {
    this.eaten.set(0);
    this.burned.set(0);
  }

  protected nudgeCounter(by: number): void {
    this.counter.update((value) => value + by);
  }

  protected deleteFood(index: number): void {
    const foods = this.foods();
    const deleted = foods[index];
    this.foods.set(foods.filter((_, i) => i !== index));
    this.toasts.show(`${deleted} deleted`, () => this.foods.set(foods));
  }

  private feedback(kcal: number, kind: LogKind): void {
    this.deltas().show(kcal, kind);
    this.pulse().pulse(kind);
  }
}
