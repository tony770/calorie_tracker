import { HttpClient, HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Optimistic } from '../optimistic';
import { Session } from '../session';

/**
 * weighted: the weight is the load; bodyweight: reps, with optional added weight (user story 49);
 * dumbbell: the weight is per hand (user story 50).
 */
export type ExerciseType = 'weighted' | 'bodyweight' | 'dumbbell';

/** Each type as the app names and explains it, in the order the sheet offers them. */
export const EXERCISE_TYPES: { value: ExerciseType; label: string; hint: string }[] = [
  { value: 'weighted', label: 'Weighted', hint: 'Barbell, machine or cable' },
  { value: 'dumbbell', label: 'Dumbbell', hint: 'Weight per hand' },
  { value: 'bodyweight', label: 'Bodyweight', hint: 'Added weight optional' },
];

/** What a user sets on their own exercise. A null rest means the app's default (2:00). */
export interface ExerciseFields {
  name: string;
  type: ExerciseType;
  defaultRestSeconds: number | null;
}

/** An exercise as GET /api/exercises returns it; `custom` is true for one of the user's own. */
export interface Exercise extends ExerciseFields {
  id: number;
  custom: boolean;
}

/** Whether the server has given this exercise its id, so it can be edited or picked for a set. */
export function isSaved(exercise: Exercise): boolean {
  return exercise.id > 0;
}

/**
 * The exercise catalog the signed-in user can pick from: the global starter list and their own
 * (user stories 45, 46). The whole list is held and searched on the device (`matchExercises`), so
 * the picker answers as fast as the user types. Creating and editing go through the optimistic
 * update layer; an edit offers undo. Creating offers none: it takes nothing away.
 */
@Injectable({ providedIn: 'root' })
export class Exercises {
  private readonly http = inject(HttpClient);
  private readonly optimistic = inject(Optimistic);
  private readonly session = inject(Session);

  private readonly list = signal<Exercise[]>([]);
  private readonly loadedOnce = signal(false);
  private readonly loadFailedLast = signal(false);
  /** Counts local changes, so a load answered after one can tell it is out of date. */
  private changes = 0;
  /** Ids for exercises the server hasn't answered for yet: negative, one per creation. */
  private nextUnsavedId = -1;

  /** Sorted by name, ignoring case. */
  readonly all = this.list.asReadonly();
  /** False until the first load answers, so a screen can tell "none yet" from "not loaded". */
  readonly loaded = this.loadedOnce.asReadonly();
  /** The last load failed; a screen can say so. */
  readonly loadFailed = this.loadFailedLast.asReadonly();

  constructor() {
    // The store outlives a session: never show one user's own exercises to the next (user story 12).
    effect(() => {
      if (this.session.state().kind === 'signed-out') this.forget();
    });
  }

  /** Fetches the catalog from the server, replacing what is held. */
  load(): void {
    const changesBefore = this.changes;
    this.http.get<Exercise[]>('/api/exercises').subscribe({
      next: (list) => {
        // A change made while this was on its way isn't in it: keep each local change over it.
        this.list.set(this.changes === changesBefore ? list : this.withLocalChanges(list));
        this.loadedOnce.set(true);
        this.loadFailedLast.set(false);
      },
      error: () => this.loadFailedLast.set(true),
    });
  }

  /** The loaded list, with each exercise changed or created here since in place of the server's. */
  private withLocalChanges(loaded: Exercise[]): Exercise[] {
    const local = new Map(this.list().map((exercise) => [exercise.id, exercise]));
    const merged = loaded.map((exercise) => local.get(exercise.id) ?? exercise);
    const loadedIds = new Set(loaded.map((exercise) => exercise.id));
    return byName([...merged, ...this.list().filter((exercise) => !loadedIds.has(exercise.id))]);
  }

  /**
   * Creates one of the user's own exercises (user story 46). Resolves to it as saved, with its id,
   * or to undefined if the server refused it (the user has been told why).
   */
  async create(fields: ExerciseFields): Promise<Exercise | undefined> {
    const unsaved: Exercise = { ...fields, id: this.nextUnsavedId--, custom: true };
    return this.optimistic.run<Exercise>({
      apply: () => this.put(unsaved.id, unsaved),
      revert: () => this.put(unsaved.id, undefined),
      send: async () => {
        const saved = await firstValueFrom(this.http.post<Exercise>('/api/exercises', fields));
        this.put(unsaved.id, undefined);
        this.put(saved.id, saved);
        return saved;
      },
      failureMessage: failureMessage('create', fields.name),
    });
  }

  /** Changes one of the user's own exercises (user story 48: its type, and its rest time). */
  async edit(exercise: Exercise, fields: ExerciseFields): Promise<void> {
    const edited: Exercise = { ...exercise, ...fields };
    await this.optimistic.run({
      ...this.change(exercise, edited),
      failureMessage: failureMessage('change', fields.name),
      undo: () => ({
        message: 'Exercise changed',
        change: { ...this.change(edited, exercise), failureMessage: "Couldn't undo your change." },
      }),
    });
  }

  /** Turns `from` into `to`: at once here, then on the server (PUT). */
  private change(from: Exercise, to: Exercise) {
    const { name, type, defaultRestSeconds } = to;
    return {
      apply: () => this.put(from.id, to),
      revert: () => this.put(from.id, from),
      send: () =>
        firstValueFrom(
          this.http.put<Exercise>(`/api/exercises/${from.id}`, { name, type, defaultRestSeconds }),
        ),
    };
  }

  private forget(): void {
    this.list.set([]);
    this.loadedOnce.set(false);
    this.loadFailedLast.set(false);
  }

  /** Sets the exercise with this id (none, to remove it), keeping the list in name order. */
  private put(id: number, exercise: Exercise | undefined): void {
    this.changes++;
    this.list.update((list) => {
      const others = list.filter((other) => other.id !== id);
      const next = exercise ? [...others, exercise] : others;
      return byName(next);
    });
  }
}

function byName(list: Exercise[]): Exercise[] {
  return list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

/**
 * Why a create or edit didn't save. The server refuses a name that a global exercise or one of the
 * user's own already has (409), so the message doesn't say whose it is.
 */
function failureMessage(action: 'create' | 'change', name: string) {
  return (error: unknown) =>
    error instanceof HttpErrorResponse && error.status === HttpStatusCode.Conflict
      ? `There's already an exercise called ${name}.`
      : `Couldn't ${action} the exercise. Check your connection and try again.`;
}
