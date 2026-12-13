import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideApiHttpClient } from '../app.config';
import { Device } from '../device';
import { Session } from '../session';
import { Toasts } from '../ui/toasts';
import { WeighIns } from './weigh-ins';

/**
 * The user's weigh-ins as the app holds them, with the API faked at the HTTP boundary. Saves are
 * optimistic (user stories 34, 35), a same-day save replaces (story 39), and each save offers undo.
 */
describe('WeighIns', () => {
  let api: HttpTestingController;
  let weighIns: WeighIns;
  let toasts: Toasts;

  const loggedAt = new Date('2026-12-10T07:30:00Z');
  const TODAY = '2026-12-10';
  const TREND_URL = `/api/weight-trend?localDate=${TODAY}`;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideApiHttpClient(),
        provideHttpClientTesting(),
        { provide: Device, useValue: { today: () => TODAY, now: () => new Date(loggedAt) } },
      ],
    });
    api = TestBed.inject(HttpTestingController);
    weighIns = TestBed.inject(WeighIns);
    toasts = TestBed.inject(Toasts);
  });
  afterEach(() => {
    // Every saved change fetches the trend again; the tests that care answer it themselves.
    api.match(TREND_URL);
    api.verify();
    vi.useRealTimers();
  });

  /** Loads the given weigh-ins (newest first, as GET /api/weigh-ins answers). */
  function loaded(list: { id: number; localDate: string; weightKg: number }[]) {
    weighIns.load();
    api.expectOne('/api/weigh-ins').flush(list);
    api.expectOne(TREND_URL).flush(trendOf(list));
  }

  /** A trend as GET /api/weight-trend answers it, for weigh-ins given newest first. */
  function trendOf(list: { id: number; localDate: string; weightKg: number }[], trendKg = 80) {
    return {
      points: [...list].reverse().map((weighIn) => ({ ...weighIn, trendKg })),
      change7Kg: null,
      change30Kg: null,
    };
  }

  /** Lets the answered request reach the store, without moving the clock. */
  const settle = () => vi.advanceTimersByTimeAsync(0);

  it('knows the latest weigh-in once loaded', () => {
    loaded([
      { id: 2, localDate: '2026-12-09', weightKg: 80.2 },
      { id: 1, localDate: '2026-12-04', weightKg: 81 },
    ]);

    expect(weighIns.latest()).toEqual({ id: 2, localDate: '2026-12-09', weightKg: 80.2 });
  });

  it("loads the trend with the weigh-ins, as of the device's today", () => {
    weighIns.load();
    api.expectOne('/api/weigh-ins').flush([{ id: 1, localDate: '2026-12-09', weightKg: 80.2 }]);
    api.expectOne(TREND_URL).flush({
      points: [{ id: 1, localDate: '2026-12-09', weightKg: 80.2, trendKg: 80.2 }],
      change7Kg: -0.4,
      change30Kg: null,
    });

    expect(weighIns.trend()).toEqual({
      points: [{ id: 1, localDate: '2026-12-09', weightKg: 80.2, trendKg: 80.2 }],
      change7Kg: -0.4,
      change30Kg: null,
    });
  });

  it('shows a new weigh-in before the server answers, and posts it', () => {
    loaded([{ id: 1, localDate: '2026-12-09', weightKg: 80.2 }]);

    weighIns.save({ localDate: '2026-12-10', weightKg: 79.8, loggedAt, units: 'metric' });

    expect(weighIns.latest()).toMatchObject({ localDate: '2026-12-10', weightKg: 79.8 });
    const request = api.expectOne({ method: 'POST', url: '/api/weigh-ins' });
    expect(request.request.body).toEqual({
      localDate: '2026-12-10',
      weightKg: 79.8,
      loggedAt: '2026-12-10T07:30:00.000Z',
    });
    request.flush({ id: 2, localDate: '2026-12-10', weightKg: 79.8, replacedWeightKg: null });
  });

  it('keeps one weigh-in per local date: a same-day save replaces it', () => {
    loaded([{ id: 1, localDate: '2026-12-10', weightKg: 80.2 }]);

    weighIns.save({ localDate: '2026-12-10', weightKg: 79.8, loggedAt, units: 'metric' });

    expect(weighIns.all()).toEqual([{ id: 1, localDate: '2026-12-10', weightKg: 79.8 }]);
    expect(weighIns.on('2026-12-10')?.weightKg).toBe(79.8);
    api
      .expectOne('/api/weigh-ins')
      .flush({ id: 1, localDate: '2026-12-10', weightKg: 79.8, replacedWeightKg: 80.2 });
  });

  it('files a past weigh-in by date, so the latest stays the latest', () => {
    loaded([{ id: 1, localDate: '2026-12-10', weightKg: 80.2 }]);

    weighIns.save({ localDate: '2026-12-01', weightKg: 81.5, loggedAt, units: 'metric' });

    expect(weighIns.latest()?.localDate).toBe('2026-12-10');
    expect(weighIns.all().map((weighIn) => weighIn.localDate)).toEqual([
      '2026-12-10',
      '2026-12-01',
    ]);
    api
      .expectOne('/api/weigh-ins')
      .flush({ id: 2, localDate: '2026-12-01', weightKg: 81.5, replacedWeightKg: null });
  });

  it("says a same-day save replaced the earlier weigh-in, in the user's units", async () => {
    loaded([{ id: 1, localDate: '2026-12-10', weightKg: 80.2 }]);

    weighIns.save({ localDate: '2026-12-10', weightKg: 79.8, loggedAt, units: 'imperial' });
    api
      .expectOne('/api/weigh-ins')
      .flush({ id: 1, localDate: '2026-12-10', weightKg: 79.8, replacedWeightKg: 80.2 });
    await settle();

    expect(toasts.current()).toMatchObject({
      message: 'Replaced the earlier 176.8 lb',
      undoable: true,
    });
  });

  it('rolls a failed save back, putting back the weigh-in it replaced', async () => {
    loaded([{ id: 1, localDate: '2026-12-10', weightKg: 80.2 }]);

    weighIns.save({ localDate: '2026-12-10', weightKg: 79.8, loggedAt, units: 'metric' });
    api.expectOne('/api/weigh-ins').flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(weighIns.all()).toEqual([{ id: 1, localDate: '2026-12-10', weightKg: 80.2 }]);
    expect(toasts.current()).toMatchObject({ kind: 'failure' });
  });

  it('undoes a new weigh-in by deleting it', async () => {
    loaded([{ id: 1, localDate: '2026-12-09', weightKg: 80.2 }]);
    weighIns.save({ localDate: '2026-12-10', weightKg: 79.8, loggedAt, units: 'metric' });
    api
      .expectOne('/api/weigh-ins')
      .flush({ id: 2, localDate: '2026-12-10', weightKg: 79.8, replacedWeightKg: null });
    await settle();

    toasts.undo();

    expect(weighIns.latest()?.localDate).toBe('2026-12-09');
    api
      .expectOne({ method: 'DELETE', url: '/api/weigh-ins/2' })
      .flush(null, { status: 204, statusText: 'No Content' });
  });

  it('undoes a replacement by putting the old weight back', async () => {
    loaded([{ id: 1, localDate: '2026-12-10', weightKg: 80.2 }]);
    weighIns.save({ localDate: '2026-12-10', weightKg: 79.8, loggedAt, units: 'metric' });
    api
      .expectOne('/api/weigh-ins')
      .flush({ id: 1, localDate: '2026-12-10', weightKg: 79.8, replacedWeightKg: 80.2 });
    await settle();

    toasts.undo();

    expect(weighIns.on('2026-12-10')?.weightKg).toBe(80.2);
    const request = api.expectOne({ method: 'PUT', url: '/api/weigh-ins/1' });
    expect(request.request.body).toEqual({ weightKg: 80.2 });
    request.flush({ id: 1, localDate: '2026-12-10', weightKg: 80.2 });
  });

  it("doesn't let a reload that answers late wipe out a weigh-in saved meanwhile", () => {
    loaded([{ id: 1, localDate: '2026-12-09', weightKg: 80.2 }]);
    weighIns.load(); // Home opened again…
    weighIns.save({ localDate: '2026-12-10', weightKg: 79.8, loggedAt, units: 'metric' });

    // …and its list, read before the save, arrives after it.
    api
      .expectOne({ method: 'GET', url: '/api/weigh-ins' })
      .flush([{ id: 1, localDate: '2026-12-09', weightKg: 80.2 }]);

    expect(weighIns.latest()).toMatchObject({ localDate: '2026-12-10', weightKg: 79.8 });
    api.expectOne({ method: 'POST', url: '/api/weigh-ins' });
  });

  describe('editing a past weigh-in', () => {
    const dec9 = { id: 1, localDate: '2026-12-09', weightKg: 80.2 };
    const dec10 = { id: 2, localDate: '2026-12-10', weightKg: 79.8 };

    it('shows the new weight at once, saves it, then fetches the trend it changed', async () => {
      loaded([dec10, dec9]);

      weighIns.edit(dec9, 81);

      expect(weighIns.on('2026-12-09')?.weightKg).toBe(81);
      const request = api.expectOne({ method: 'PUT', url: '/api/weigh-ins/1' });
      expect(request.request.body).toEqual({ weightKg: 81 });
      request.flush({ ...dec9, weightKg: 81 });
      await settle();

      const newTrend = trendOf([dec10, { ...dec9, weightKg: 81 }], 80.5);
      api.expectOne(TREND_URL).flush(newTrend);
      expect(weighIns.trend()).toEqual(newTrend);
      expect(toasts.current()).toMatchObject({ message: 'Weigh-in changed', undoable: true });
    });

    it('undoes an edit by putting the old weight back', async () => {
      loaded([dec10, dec9]);
      weighIns.edit(dec9, 81);
      api.expectOne('/api/weigh-ins/1').flush({ ...dec9, weightKg: 81 });
      await settle();

      toasts.undo();

      expect(weighIns.on('2026-12-09')?.weightKg).toBe(80.2);
      const request = api.expectOne({ method: 'PUT', url: '/api/weigh-ins/1' });
      expect(request.request.body).toEqual({ weightKg: 80.2 });
      request.flush(dec9);
    });

    it('rolls a failed edit back', async () => {
      loaded([dec10, dec9]);

      weighIns.edit(dec9, 81);
      api.expectOne('/api/weigh-ins/1').flush(null, { status: 500, statusText: 'Server Error' });
      await settle();

      expect(weighIns.all()).toEqual([dec10, dec9]);
      expect(toasts.current()).toMatchObject({ kind: 'failure' });
    });
  });

  describe('deleting a past weigh-in', () => {
    const dec9 = { id: 1, localDate: '2026-12-09', weightKg: 80.2 };
    const dec10 = { id: 2, localDate: '2026-12-10', weightKg: 79.8 };

    it('takes it out at once, deletes it, then fetches the trend', async () => {
      loaded([dec10, dec9]);

      weighIns.delete(dec9);

      expect(weighIns.all()).toEqual([dec10]);
      api
        .expectOne({ method: 'DELETE', url: '/api/weigh-ins/1' })
        .flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      api.expectOne(TREND_URL).flush(trendOf([dec10]));
      expect(weighIns.trend()?.points.map((point) => point.id)).toEqual([2]);
      expect(toasts.current()).toMatchObject({ message: 'Weigh-in deleted', undoable: true });
    });

    it('undoes a delete by weighing in again on that date, under its new id', async () => {
      loaded([dec10, dec9]);
      weighIns.delete(dec9);
      api.expectOne('/api/weigh-ins/1').flush(null, { status: 204, statusText: 'No Content' });
      await settle();

      toasts.undo();

      expect(weighIns.on('2026-12-09')?.weightKg).toBe(80.2);
      const request = api.expectOne({ method: 'POST', url: '/api/weigh-ins' });
      expect(request.request.body).toMatchObject({ localDate: '2026-12-09', weightKg: 80.2 });
      request.flush({ id: 7, localDate: '2026-12-09', weightKg: 80.2, replacedWeightKg: null });
      await settle();

      expect(weighIns.on('2026-12-09')?.id).toBe(7);
    });

    it('puts a weigh-in whose delete failed back', async () => {
      loaded([dec10, dec9]);

      weighIns.delete(dec9);
      api.expectOne('/api/weigh-ins/1').flush(null, { status: 500, statusText: 'Server Error' });
      await settle();

      expect(weighIns.all()).toEqual([dec10, dec9]);
      expect(toasts.current()).toMatchObject({ kind: 'failure' });
    });
  });

  it('keeps the newest trend when an older request answers after it', async () => {
    const dec9 = { id: 1, localDate: '2026-12-09', weightKg: 80.2 };
    loaded([dec9]);
    weighIns.load(); // Home opened again, while…
    api.expectOne('/api/weigh-ins').flush([dec9]);
    weighIns.edit(dec9, 81); // …an edit saves, and fetches the trend once more.
    api.expectOne('/api/weigh-ins/1').flush({ ...dec9, weightKg: 81 });
    await settle();

    const [older, newer] = api.match(TREND_URL);
    newer.flush(trendOf([{ ...dec9, weightKg: 81 }], 81));
    older.flush(trendOf([dec9], 80.2));

    expect(weighIns.trend()?.points[0].trendKg).toBe(81);
  });

  it('says when the trend could not be loaded, and stops saying so once it loads', () => {
    weighIns.load();
    api.expectOne('/api/weigh-ins').flush([]);
    api.expectOne(TREND_URL).flush(null, { status: 500, statusText: 'Server Error' });
    expect(weighIns.trendFailed()).toBe(true);

    weighIns.load();
    api.expectOne('/api/weigh-ins').flush([]);
    api.expectOne(TREND_URL).flush(trendOf([]));
    expect(weighIns.trendFailed()).toBe(false);
  });

  it('says when the weigh-ins could not be loaded', () => {
    weighIns.load();
    api.expectOne('/api/weigh-ins').flush(null, { status: 500, statusText: 'Server Error' });

    expect(weighIns.loadFailed()).toBe(true);
    expect(weighIns.loaded()).toBe(false);
  });

  it("forgets the user's weigh-ins when their session ends, so the next user never sees them", () => {
    loaded([{ id: 1, localDate: '2026-12-09', weightKg: 80.2 }]);

    TestBed.inject(Session).ended();
    TestBed.tick();

    expect(weighIns.all()).toEqual([]);
    expect(weighIns.loaded()).toBe(false);
  });
});
