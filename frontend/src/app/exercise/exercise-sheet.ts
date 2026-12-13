import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { Button } from '../ui/button';
import { stepValue } from '../ui/stepper-value';
import { normalizedName } from './exercise-match';
import { ExerciseFields, ExerciseType, Exercises } from './exercises';

/** The server's bounds (ExerciseRules). */
const MAX_NAME_LENGTH = 80;
/** 0 stands for "the app's default"; otherwise 15 s to 15 min, in 15 s taps. */
const REST = { step: 15, min: 0, max: 900 };
const DEFAULT_REST = '2:00';

export const TYPES: { value: ExerciseType; label: string; hint: string }[] = [
  { value: 'weighted', label: 'Weighted', hint: 'Barbell, machine or cable' },
  { value: 'dumbbell', label: 'Dumbbell', hint: 'Weight per hand' },
  { value: 'bodyweight', label: 'Bodyweight', hint: 'Added weight optional' },
];

/** A rest time as the sheet shows it: "1:30", or the default's for none. */
export function formatRest(seconds: number | null): string {
  if (seconds === null || seconds === 0) return `Default (${DEFAULT_REST})`;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * The form for one of the user's own exercises: its name, type and optional rest time (user
 * stories 46, 48). It saves nothing itself: it says what was submitted, and the picker creates or
 * edits. A name another exercise has is caught here, before the server would refuse it.
 */
@Component({
  selector: 'app-exercise-sheet',
  imports: [Button],
  styleUrl: './exercise-sheet.css',
  host: { '(keydown.escape)': 'closed.emit()' },
  template: `
    <form class="sheet" data-testid="exercise-sheet" (submit)="$event.preventDefault(); submit()">
      <h3 tabindex="-1" #title>{{ heading() }}</h3>

      <label class="name">
        Name
        <input
          type="text"
          data-testid="exercise-name"
          autocomplete="off"
          enterkeyhint="done"
          [attr.maxlength]="maxNameLength"
          [value]="name()"
          (input)="name.set($any($event.target).value)"
        />
      </label>
      @if (nameProblem(); as problem) {
        <p class="problem" data-testid="exercise-name-problem">{{ problem }}</p>
      }

      <fieldset class="types">
        <legend>Type</legend>
        @for (option of types; track option.value) {
          <label [attr.data-testid]="'exercise-type-' + option.value">
            <input
              type="radio"
              name="type"
              [value]="option.value"
              [checked]="type() === option.value"
              (change)="type.set(option.value)"
            />
            <span class="label">{{ option.label }}</span>
            <span class="hint">{{ option.hint }}</span>
          </label>
        }
      </fieldset>

      <div class="rest">
        <span id="rest-label">Rest between sets</span>
        <div class="rest-control">
          <button
            type="button"
            appButton
            aria-label="Shorter rest"
            data-testid="rest-shorter"
            [disabled]="rest() <= restBounds.min"
            (click)="stepRest(-1)"
          >
            −
          </button>
          <output class="numeric" aria-labelledby="rest-label" data-testid="exercise-rest">{{
            restText()
          }}</output>
          <button
            type="button"
            appButton
            aria-label="Longer rest"
            data-testid="rest-longer"
            [disabled]="rest() >= restBounds.max"
            (click)="stepRest(1)"
          >
            +
          </button>
        </div>
      </div>

      <div class="actions">
        <button type="button" appButton data-testid="cancel-exercise" (click)="closed.emit()">
          Cancel
        </button>
        <button
          type="submit"
          appButton
          variant="primary"
          data-testid="save-exercise"
          [disabled]="!canSave()"
        >
          Save
        </button>
      </div>
    </form>
  `,
})
export class ExerciseSheet {
  readonly heading = input.required<string>();
  /** What the form starts from: a typed name for a new exercise, or the exercise being edited. */
  readonly start = input.required<ExerciseFields>();
  /** The id of the exercise being edited, so its own name doesn't count as taken. */
  readonly editingId = input<number>();
  readonly submitted = output<ExerciseFields>();
  /** Cancelled: the parent hides the sheet. */
  readonly closed = output<void>();

  private readonly exercises = inject(Exercises);

  protected readonly types = TYPES;
  protected readonly maxNameLength = MAX_NAME_LENGTH;
  protected readonly restBounds = REST;

  protected readonly name = linkedSignal(() => this.start().name);
  protected readonly type = linkedSignal(() => this.start().type);
  /** In seconds; 0 for the default. */
  protected readonly rest = linkedSignal(() => this.start().defaultRestSeconds ?? 0);
  protected readonly restText = computed(() => formatRest(this.rest()));

  private readonly normalized = computed(() => normalizedName(this.name()));

  /** Why the name can't be saved, or null. Blank says nothing: the disabled Save is enough. */
  protected readonly nameProblem = computed(() => {
    const name = this.normalized();
    if (name === '') return null;
    if (name.length > MAX_NAME_LENGTH) return `Up to ${MAX_NAME_LENGTH} characters.`;
    const taken = this.exercises
      .all()
      .some(
        (other) =>
          other.id !== this.editingId() &&
          normalizedName(other.name).toLowerCase() === name.toLowerCase(),
      );
    return taken ? `There's already an exercise called ${name}.` : null;
  });

  protected readonly canSave = computed(() => this.normalized() !== '' && !this.nameProblem());

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  constructor() {
    // Screen readers and keyboards start in the sheet, not on the row that opened it.
    afterNextRender(() => this.title().nativeElement.focus());
  }

  protected stepRest(direction: 1 | -1): void {
    this.rest.set(stepValue(this.rest(), direction, REST));
  }

  protected submit(): void {
    if (!this.canSave()) return;
    this.submitted.emit({
      name: this.normalized(),
      type: this.type(),
      defaultRestSeconds: this.rest() === 0 ? null : this.rest(),
    });
  }
}
