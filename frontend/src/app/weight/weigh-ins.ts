import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { Device } from '../device';
import { Optimistic } from '../optimistic';
import { Session } from '../session';
import { DisplayUnits, formatWeight } from '../units';

/** A weigh-in as GET /api/weigh-ins returns it: kg (ADR-0009) on a local date (ADR-0008). */
export interface WeighIn {
  id: number;
  localDate: string;
  weightKg: number;
}

/** A weigh-in with the trend weight as of its date, in kg (ADR-0006). */
export interface TrendPoint extends WeighIn {
  trendKg: number;
}

/**
 * GET /api/weight-trend: every weigh-in with its trend, oldest first, and how far the trend moved
 * over the 7 and 30 days up to today (null without a weigh-in that far back).
 */
export interface WeightTrend {
  points: TrendPoint[];
  change7Kg: number | null;
  change30Kg: number | null;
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

/** Whether the server has given this weigh-in its id, so it can be edited or deleted. */
export function isSaved(weighIn: WeighIn): boolean {
  return weighIn.id !== UNSAVED;
}

/**
 * The signed-in user's weigh-ins, newest first, as the app shows them. Saves go through the
 * optimistic update layer, so they show at once, roll back if the server refuses them, and offer
 * undo once saved. The trend (ADR-0006) is the server's, fetched again after each saved change. One weigh-in per local date: saving on a date that has one replaces it
 * (user story 39).
 */
@Injectable({ providedIn: 'root' })
export class WeighIns {
  private readonly http = inject(HttpClient);
  private readonly optimistic = inject(Optimistic);
  private readonly session = inject(Session);
  private readonly device = inject(Device);

  private readonly list = signal<WeighIn[]>([]);
  private readonly loadedOnce = signal(false);
  private readonly loadFailedLast = signal(false);
  private readonly trendHeld = signal<WeightTrend | undefined>(undefined);
  private readonly trendFailedLast = signal(false);
  /** Counts local changes, so a load answered after one can tell it is out of date. */
  private changes = 0;
  /** Counts trend requests, so only the newest one's answer is kept. */
  private trendRequests = 0;
  /** Newest local date first. */
  readonly all = this.list.asReadonly();
  /** False until the first load answers, so a screen can tell "none yet" from "not loaded". */
  readonly loaded = this.loadedOnce.asReadonly();
  /** The last load failed; a screen can say so. */
  readonly loadFailed = this.loadFailedLast.asReadonly();
  readonly latest = computed<WeighIn | undefined>(() => this.list()[0]);
  /**
   * The trend as the server last derived it; undefined until it first answers. It follows a change
   * once the server has saved it, while the weigh-ins themselves change at once.
   */
  readonly trend = this.trendHeld.asReadonly();
  /** The last trend request failed; a screen can say so. */
  readonly trendFailed = this.trendFailedLast.asReadonly();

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
    this.loadTrend();
  }

  /** Fetches the trend as of the device's today (ADR-0008). */
  private loadTrend(): void {
    const request = ++this.trendRequests;
    this.http
      .get<WeightTrend>('/api/weight-trend', { params: { localDate: this.device.today() } })
      .subscribe({
        // Only the newest request's answer: an older one may predate a change.
        next: (trend) => {
          if (request !== this.trendRequests) return;
          this.trendHeld.set(trend);
          this.trendFailedLast.set(false);
        },
        error: () => {
          if (request === this.trendRequests) this.trendFailedLast.set(true);
        },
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
      send: () => this.post(localDate, weightKg, loggedAt),
      failureMessage: "Couldn't save your weigh-in. Check your connection and try again.",
      undo: (saved) => this.undoOf(saved, units),
    });
  }

  /** Changes a weigh-in's weight (user story 42); its local date stays. */
  async edit(weighIn: WeighIn, weightKg: number): Promise<void> {
    await this.optimistic.run({
      ...this.weightChange(weighIn, weightKg),
      failureMessage: "Couldn't change your weigh-in. Check your connection and try again.",
      undo: () => ({
        message: 'Weigh-in changed',
        change: {
          ...this.weightChange({ ...weighIn, weightKg }, weighIn.weightKg),
          failureMessage: "Couldn't undo your change.",
        },
      }),
    });
  }

  /** Deletes a weigh-in (user story 42); undo weighs in again on its date. */
  async delete(weighIn: WeighIn): Promise<void> {
    await this.optimistic.run({
      ...this.removal(weighIn),
      failureMessage: "Couldn't delete your weigh-in. Check your connection and try again.",
      undo: () => ({
        message: 'Weigh-in deleted',
        change: {
          apply: () => this.putOn(weighIn.localDate, { ...weighIn, id: UNSAVED }),
          revert: () => this.putOn(weighIn.localDate, undefined),
          // The server gives it a new id. Its logged-at time becomes now: the list doesn't hold the old one.
          send: () => this.post(weighIn.localDate, weighIn.weightKg, this.device.now()),
          failureMessage: "Couldn't undo your delete.",
        },
      }),
    });
  }

  /** Saves a weigh-in on its date (POST), then holds it under the id the server gave it. */
  private async post(localDate: string, weightKg: number, loggedAt: Date): Promise<Saved> {
    const saved = await this.sendThenRefreshTrend(
      this.http.post<Saved>('/api/weigh-ins', {
        localDate,
        weightKg,
        loggedAt: loggedAt.toISOString(),
      }),
    );
    // A new weigh-in now has its real id, which its undo (or a later edit) needs.
    this.putOn(localDate, { id: saved.id, localDate, weightKg: saved.weightKg });
    return saved;
  }

  /** Takes a saved weigh-in out: at once here, then on the server (DELETE). */
  private removal(weighIn: WeighIn) {
    return {
      apply: () => this.putOn(weighIn.localDate, undefined),
      revert: () => this.putOn(weighIn.localDate, weighIn),
      send: () => this.sendThenRefreshTrend(this.http.delete<void>(`/api/weigh-ins/${weighIn.id}`)),
    };
  }

  /** Sets a saved weigh-in's weight: at once here, then on the server (PUT). */
  private weightChange(weighIn: WeighIn, weightKg: number) {
    return {
      apply: () => this.putOn(weighIn.localDate, { ...weighIn, weightKg }),
      revert: () => this.putOn(weighIn.localDate, weighIn),
      send: () =>
        this.sendThenRefreshTrend(
          this.http.put<WeighIn>(`/api/weigh-ins/${weighIn.id}`, { weightKg }),
        ),
    };
  }

  /** Sends a change; once the server has saved it, fetches the trend it changed (ADR-0006). */
  private async sendThenRefreshTrend<T>(request: Observable<T>): Promise<T> {
    const answer = await firstValueFrom(request);
    this.loadTrend();
    return answer;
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
        change: { ...this.removal(savedWeighIn), failureMessage: "Couldn't undo your weigh-in." },
      };
    }
    return {
      message: `Replaced the earlier ${formatWeight(replaced, units)}`,
      change: {
        ...this.weightChange(savedWeighIn, replaced),
        failureMessage: "Couldn't undo your weigh-in.",
      },
    };
  }

  private forget(): void {
    this.list.set([]);
    this.loadedOnce.set(false);
    this.loadFailedLast.set(false);
    this.trendHeld.set(undefined);
    this.trendFailedLast.set(false);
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
