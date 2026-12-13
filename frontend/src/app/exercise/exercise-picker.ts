import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Button } from '../ui/button';
import { matchExercises } from './exercise-match';
import { ExerciseSheet } from './exercise-sheet';
import { EXERCISE_TYPES, Exercise, ExerciseFields, Exercises, isSaved } from './exercises';

type Sheet = { kind: 'create'; name: string } | { kind: 'edit'; exercise: Exercise };

/**
 * Finds an exercise as the user types (user story 45), searching the global catalog and their own
 * on the device, and offers "Create" when no exercise has the typed name (story 46). Their own
 * exercises can be edited from here (story 48).
 *
 * With `pickable` (the default), tapping an exercise emits `picked`, and so does creating one, once
 * the server has given it an id. Without it, the picker only browses, creates and edits.
 */
@Component({
  selector: 'app-exercise-picker',
  imports: [Button, ExerciseSheet],
  styleUrl: './exercise-picker.css',
  template: `
    @if (sheet(); as open) {
      @if (open.kind === 'create') {
        <app-exercise-sheet
          heading="New exercise"
          [start]="{ name: open.name, type: 'weighted', defaultRestSeconds: null }"
          (submitted)="create($event)"
          (closed)="sheet.set(null)"
        />
      } @else {
        <app-exercise-sheet
          [heading]="'Edit ' + open.exercise.name"
          [start]="open.exercise"
          [editingId]="open.exercise.id"
          (submitted)="edit(open.exercise, $event)"
          (closed)="sheet.set(null)"
        />
      }
    } @else {
      <label class="search">
        <span class="visually-hidden">Find an exercise</span>
        <input
          type="search"
          placeholder="Find an exercise"
          autocomplete="off"
          enterkeyhint="search"
          data-testid="exercise-search"
          [value]="query()"
          (input)="query.set($any($event.target).value)"
          (keydown.enter)="enter()"
        />
      </label>

      <p class="visually-hidden" aria-live="polite">{{ resultsAnnouncement() }}</p>

      <ul class="results" data-testid="exercise-results">
        @for (exercise of result().matches; track exercise.id) {
          <li data-testid="exercise-row">
            @if (pickable()) {
              <button
                type="button"
                class="pick"
                [disabled]="!isSaved(exercise)"
                (click)="picked.emit(exercise)"
              >
                <span class="name" data-testid="exercise-row-name">{{ exercise.name }}</span>
                <span class="type">{{ typeLabel(exercise) }}</span>
              </button>
            } @else {
              <span class="pick">
                <span class="name" data-testid="exercise-row-name">{{ exercise.name }}</span>
                <span class="type">{{ typeLabel(exercise) }}</span>
              </span>
            }
            @if (exercise.custom) {
              <!-- Not until the server has given it an id: there is nothing yet to change. -->
              <button
                type="button"
                appButton
                variant="quiet"
                data-testid="edit-exercise"
                [disabled]="!isSaved(exercise)"
                [attr.aria-label]="'Edit ' + exercise.name"
                (click)="sheet.set({ kind: 'edit', exercise })"
              >
                Edit
              </button>
            }
          </li>
        }
        <!-- Last: a match is likelier what the user meant than a new exercise (user story 47). -->
        @if (result().create; as name) {
          <li>
            <button
              type="button"
              class="create"
              data-testid="create-exercise"
              (click)="sheet.set({ kind: 'create', name })"
            >
              <span aria-hidden="true">+</span> Create “{{ name }}”
            </button>
          </li>
        }
      </ul>

      @if (exercises.loadFailed() && !exercises.loaded()) {
        <p class="status" data-testid="exercises-load-failed">
          Couldn't load the exercises. Check your connection, then
          <button
            type="button"
            appButton
            variant="quiet"
            data-testid="retry-exercises"
            (click)="exercises.load()"
          >
            try again
          </button>
        </p>
      }
    }
  `,
})
export class ExercisePicker {
  readonly pickable = input(true);
  readonly picked = output<Exercise>();

  protected readonly exercises = inject(Exercises);
  protected readonly isSaved = isSaved;

  protected readonly query = signal('');
  protected readonly result = computed(() => matchExercises(this.query(), this.exercises.all()));
  protected readonly sheet = signal<Sheet | null>(null);

  protected readonly resultsAnnouncement = computed(() => {
    if (this.query().trim() === '') return '';
    const count = this.result().matches.length;
    return count === 0 ? 'No matching exercises' : `${count} matching exercises`;
  });

  constructor() {
    this.exercises.load();
  }

  protected typeLabel(exercise: Exercise): string {
    const type =
      EXERCISE_TYPES.find((option) => option.value === exercise.type)?.label ?? exercise.type;
    return exercise.custom ? `${type} · yours` : type;
  }

  /** Enter picks the best match, or creates the name when nothing matches. */
  protected enter(): void {
    const { matches, create } = this.result();
    const best = matches[0];
    if (this.pickable() && best && isSaved(best)) {
      this.picked.emit(best);
    } else if (create && matches.length === 0) {
      this.sheet.set({ kind: 'create', name: create });
    }
  }

  protected async create(fields: ExerciseFields): Promise<void> {
    this.sheet.set(null);
    this.query.set('');
    const created = await this.exercises.create(fields);
    if (created && this.pickable()) this.picked.emit(created);
  }

  protected edit(exercise: Exercise, fields: ExerciseFields): void {
    this.sheet.set(null);
    void this.exercises.edit(exercise, fields);
  }
}
