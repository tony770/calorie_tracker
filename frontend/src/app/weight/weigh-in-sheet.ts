import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { formatLocalDate } from '../dates';
import { Device } from '../device';
import { Button } from '../ui/button';
import { Keypad } from '../ui/keypad';
import { Stepper } from '../ui/stepper';
import { DisplayUnits, formatWeight, fromStoredKg, toStoredKg, weightUnit } from '../units';
import { WeighIn, WeighIns } from './weigh-ins';

/** Fine adjustment per tap (ticket 07): a typical day-to-day change, not a plate step. */
const STEP = { metric: 0.1, imperial: 0.2 } as const;
/** Just under the server's 1000 kg limit, in each unit. */
const MAX = { metric: 999, imperial: 2200 } as const;

/**
 * The quick weigh-in (user stories 38, 39, 43), and the edit of a past one (story 42) when given
 * `editing`: then it starts from that weigh-in's weight and saves a new weight on the same date.
 *
 * The quick weigh-in: opens prefilled with the latest weigh-in, so saving is
 * one more tap. +/− for small changes, the keypad for a different number (ADR-0014). The date is
 * today unless the user picks an earlier one; if that date has a weigh-in, the sheet says it will be
 * replaced. Saving closes the sheet at once: the save itself is optimistic.
 */
@Component({
  selector: 'app-weigh-in-sheet',
  imports: [Button, Keypad, Stepper],
  styleUrl: './weigh-in-sheet.css',
  host: { '(keydown.escape)': 'closed.emit()' },
  template: `
    <section class="sheet" data-testid="weigh-in-sheet" aria-labelledby="weigh-in-title">
      <h3 id="weigh-in-title" tabindex="-1" #title>{{ heading() }}</h3>

      @if (typing()) {
        <app-keypad label="Weight" [unit]="unit()" [decimals]="1" [max]="max()" [(entry)]="entry" />
      } @else {
        <div class="weight">
          <app-stepper label="Weight" [step]="step()" [min]="1" [max]="max()" [(value)]="weight" />
          <span class="unit">{{ unit() }}</span>
        </div>
        <button
          type="button"
          appButton
          variant="quiet"
          data-testid="type-weight"
          (click)="typing.set(true)"
        >
          Type a weight
        </button>
      }

      <!-- An edit keeps its date: moving a weigh-in is delete, then weigh in on the other date. -->
      @if (!editing()) {
        <label class="date">
          Date
          <input
            type="date"
            data-testid="weigh-in-date"
            required
            [value]="date()"
            [max]="today"
            (change)="pickDate($event)"
          />
        </label>
        @if (replaces(); as notice) {
          <p class="notice" data-testid="weigh-in-replaces">{{ notice }}</p>
        }
      }

      <div class="actions">
        <button type="button" appButton data-testid="cancel-weigh-in" (click)="closed.emit()">
          Cancel
        </button>
        <button
          type="button"
          appButton
          variant="primary"
          data-testid="save-weigh-in"
          [disabled]="!canSave()"
          (click)="save()"
        >
          Save
        </button>
      </div>
    </section>
  `,
})
export class WeighInSheet {
  readonly units = input.required<DisplayUnits>();
  /** The weigh-in to edit; without one, the sheet weighs in. */
  readonly editing = input<WeighIn>();
  /** Saved or cancelled: the parent hides the sheet. */
  readonly closed = output<void>();

  private readonly weighIns = inject(WeighIns);
  private readonly device = inject(Device);

  protected readonly today = this.device.today();
  protected readonly date = signal(this.today);
  protected readonly unit = computed(() => weightUnit(this.units()));
  protected readonly step = computed(() => STEP[this.units()]);
  protected readonly max = computed(() => MAX[this.units()]);

  protected readonly heading = computed(() => {
    const editing = this.editing();
    return editing ? `Edit ${formatLocalDate(editing.localDate, this.today)}` : 'Weigh in';
  });
  private readonly startFrom = computed(() => this.editing() ?? this.weighIns.latest());

  /** With no weigh-in to start from, there's nothing to step: type one. */
  protected readonly typing = linkedSignal(() => this.startFrom() === undefined);
  /** The keypad's text, such as "79." while typing. */
  protected readonly entry = signal('');
  /** The stepper's value in the user's units, starting from the latest weigh-in. */
  protected readonly weight = linkedSignal(() => {
    const from = this.startFrom();
    return from ? fromStoredKg(from.weightKg, this.units()) : 0;
  });

  private readonly chosen = computed(() => (this.typing() ? Number(this.entry()) : this.weight()));
  protected readonly canSave = computed(() => this.chosen() > 0);

  /** Said before saving, so a replacement is never a surprise (user story 39). */
  protected readonly replaces = computed(() => {
    const existing = this.weighIns.on(this.date());
    if (!existing) return null;
    const weight = formatWeight(existing.weightKg, this.units());
    return this.date() === this.today
      ? `Replaces today's ${weight}`
      : `Replaces the ${weight} on ${formatLocalDate(this.date(), this.today)}`;
  });

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  constructor() {
    // Screen readers and keyboards start in the sheet, not on the button that is now gone.
    afterNextRender(() => this.title().nativeElement.focus());
  }

  /** A past or today's date; a cleared or future date is ignored (the picker offers neither). */
  protected pickDate(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value && input.value <= this.today) {
      this.date.set(input.value);
    } else {
      input.value = this.date();
    }
  }

  protected save(): void {
    if (!this.canSave()) return;
    const weightKg = toStoredKg(this.chosen(), this.units());
    const editing = this.editing();
    if (editing) {
      void this.weighIns.edit(editing, weightKg);
      this.closed.emit();
      return;
    }
    void this.weighIns.save({
      localDate: this.date(),
      weightKg,
      loggedAt: this.device.now(),
      units: this.units(),
    });
    this.closed.emit();
  }
}
