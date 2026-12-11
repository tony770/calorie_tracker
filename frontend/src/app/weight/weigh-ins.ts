import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Optimistic } from '../optimistic';
import { Session } from '../session';
import { DisplayUnits, formatWeight } from '../units';

/** A weigh-in as GET /api/weigh-ins returns it: kg (ADR-0009) on a local date (ADR-0008). */
export interface WeighIn {
  id: number;
  localDate: string;
  weightKg: number;
}

/** POST /api/weigh-ins: the saved weigh-in, and the weight it replaced on that date, if any. */
interface Saved extends WeighIn {
  replacedWeightKg: number | null;
}

export interface NewWeighIn {
  localDate: string;
  weightKg: number;
  loggedAt: Date;
  /** For the undo toast's wording only. */
  units: DisplayUnits;
}

/** Stands in for a weigh-in's id until the server has given it one. */
const UNSAVED = -1;

/**
 * The signed-in user's weigh-ins, newest first, as the app shows them. Saves go through the
 * optimistic update layer, so they show at once, roll back if the server refuses them, and offer
 * undo once saved. One weigh-in per local date: saving on a date that has one replaces it
 * (user story 39).
 */
@Injectable({ providedIn: 'root' })
export class WeighIns {
  private readonly http = inject(HttpClient);
  private readonly optimistic = inject(Optimistic);
  private readonly session = inject(Session);

  private readonly list = signal<WeighIn[]>([]);
  private readonly loadedOnce = signal(false);
  private readonly loadFailedLast = signal(false);
  /** Counts local changes, so a load answered after one can tell it is out of date. */
  private changes = 0;
  /** Newest local date first. */
  readonly all = this.list.asReadonly();
  /** False until the first load answers, so a screen can tell "none yet" from "not loaded". */
  readonly loaded = this.loadedOnce.asReadonly();
  /** The last load failed; a screen can say so. */
  readonly loadFailed = this.loadFailedLast.asReadonly();
  readonly latest = computed<WeighIn | undefined>(() => this.list()[0]);

  constructor() {
    // The store outlives a session: never show one user's weigh-ins to the next (user story 12).
    effect(() => {
      if (this.session.state().kind === 'signed-out') this.forget();
    });
  }

  /** Fetches the weigh-ins from the server, replacing what is held. */
  load(): void {
    const changesBefore = this.changes;
    this.http.get<WeighIn[]>('/api/weigh-ins').subscribe({
      next: (list) => {
        // A save made while this was on its way isn't in it: keep what is shown instead.
        if (this.changes === changesBefore) this.list.set(list);
        this.loadedOnce.set(true);
        this.loadFailedLast.set(false);
      },
      error: () => this.loadFailedLast.set(true),
    });
  }

  /** The weigh-in on a local date, if there is one. */
  on(localDate: string): WeighIn | undefined {
    return this.list().find((weighIn) => weighIn.localDate === localDate);
  }

  /** Saves a weigh-in; resolves once the server has answered, whether or not it saved. */
  async save({ localDate, weightKg, loggedAt, units }: NewWeighIn): Promise<void> {
    const before = this.on(localDate);
    await this.optimistic.run<Saved>({
      apply: () => this.putOn(localDate, { id: before?.id ?? UNSAVED, localDate, weightKg }),
      revert: () => this.putOn(localDate, before),
      send: async () => {
        const saved = await firstValueFrom(
          this.http.post<Saved>('/api/weigh-ins', {
            localDate,
            weightKg,
            loggedAt: loggedAt.toISOString(),
          }),
        );
        // A new weigh-in now has its real id, which its undo (or a later edit) needs.
        this.putOn(localDate, { id: saved.id, localDate, weightKg: saved.weightKg });
        return saved;
      },
      failureMessage: "Couldn't save your weigh-in. Check your connection and try again.",
      undo: (saved) => this.undoOf(saved, units),
    });
  }

  /** What takes a saved weigh-in back: delete a new one, or put back the weight it replaced. */
  private undoOf(saved: Saved, units: DisplayUnits) {
    const savedWeighIn: WeighIn = {
      id: saved.id,
      localDate: saved.localDate,
      weightKg: saved.weightKg,
    };
    const replaced = saved.replacedWeightKg;
    if (replaced === null) {
      return {
        message: 'Weigh-in saved',
        change: {
          apply: () => this.putOn(saved.localDate, undefined),
          revert: () => this.putOn(saved.localDate, savedWeighIn),
          send: () => firstValueFrom(this.http.delete<void>(`/api/weigh-ins/${saved.id}`)),
          failureMessage: "Couldn't undo your weigh-in.",
        },
      };
    }
    return {
      message: `Replaced the earlier ${formatWeight(replaced, units)}`,
      change: {
        apply: () => this.putOn(saved.localDate, { ...savedWeighIn, weightKg: replaced }),
        revert: () => this.putOn(saved.localDate, savedWeighIn),
        send: () =>
          firstValueFrom(
            this.http.put<WeighIn>(`/api/weigh-ins/${saved.id}`, { weightKg: replaced }),
          ),
        failureMessage: "Couldn't undo your weigh-in.",
      },
    };
  }

  private forget(): void {
    this.list.set([]);
    this.loadedOnce.set(false);
    this.loadFailedLast.set(false);
  }

  /** Sets the weigh-in on a local date (none, to remove it), keeping the newest first. */
  private putOn(localDate: string, weighIn: WeighIn | undefined): void {
    this.changes++;
    this.list.update((list) => {
      const others = list.filter((other) => other.localDate !== localDate);
      const next = weighIn ? [...others, weighIn] : others;
      // ISO dates sort as text.
      return next.sort((a, b) => b.localDate.localeCompare(a.localDate));
    });
  }
}
