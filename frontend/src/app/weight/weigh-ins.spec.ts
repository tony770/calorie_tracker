import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideApiHttpClient } from '../app.config';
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

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideApiHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(HttpTestingController);
    weighIns = TestBed.inject(WeighIns);
    toasts = TestBed.inject(Toasts);
  });
  afterEach(() => {
    api.verify();
    vi.useRealTimers();
  });

  /** Loads the given weigh-ins (newest first, as GET /api/weigh-ins answers). */
  function loaded(list: { id: number; localDate: string; weightKg: number }[]) {
    weighIns.load();
    api.expectOne('/api/weigh-ins').flush(list);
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
