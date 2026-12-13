import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideApiHttpClient } from '../app.config';
import { Session } from '../session';
import { Toasts } from '../ui/toasts';
import { Exercise, Exercises } from './exercises';

/**
 * The exercise catalog as the app holds it, with the API faked at the HTTP boundary (user stories
 * 45–48). Creating and editing are optimistic (stories 34, 35); an edit offers undo (story 37).
 */
describe('Exercises', () => {
  let api: HttpTestingController;
  let exercises: Exercises;
  let toasts: Toasts;

  const bench: Exercise = {
    id: 1,
    name: 'Bench press',
    type: 'weighted',
    defaultRestSeconds: null,
    custom: false,
  };
  const pullUp: Exercise = {
    id: 2,
    name: 'Pull-up',
    type: 'bodyweight',
    defaultRestSeconds: null,
    custom: false,
  };
  const ringDip: Exercise = {
    id: 50,
    name: 'Ring dip',
    type: 'bodyweight',
    defaultRestSeconds: 90,
    custom: true,
  };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideApiHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(HttpTestingController);
    exercises = TestBed.inject(Exercises);
    toasts = TestBed.inject(Toasts);
  });
  afterEach(() => {
    api.verify();
    vi.useRealTimers();
  });

  /** Loads the catalog, sorted by name as GET /api/exercises answers. */
  function loaded(list: Exercise[]) {
    exercises.load();
    api.expectOne('/api/exercises').flush(list);
  }

  /** Lets the answered request reach the store, without moving the clock. */
  const settle = () => vi.advanceTimersByTimeAsync(0);

  const names = () => exercises.all().map((exercise) => exercise.name);

  it('holds the global and own exercises once loaded', () => {
    expect(exercises.loaded()).toBe(false);

    loaded([bench, pullUp, ringDip]);

    expect(exercises.all()).toEqual([bench, pullUp, ringDip]);
    expect(exercises.loaded()).toBe(true);
  });

  it('says when the catalog could not be loaded', () => {
    exercises.load();
    api.expectOne('/api/exercises').flush(null, { status: 500, statusText: 'Server Error' });

    expect(exercises.loadFailed()).toBe(true);
    expect(exercises.loaded()).toBe(false);
  });

  describe('create', () => {
    it('shows the new exercise in name order before the server answers, and posts it', () => {
      loaded([bench, pullUp]);

      exercises.create({ name: 'Landmine press', type: 'weighted', defaultRestSeconds: 120 });

      expect(names()).toEqual(['Bench press', 'Landmine press', 'Pull-up']);
      const post = api.expectOne({ method: 'POST', url: '/api/exercises' });
      expect(post.request.body).toEqual({
        name: 'Landmine press',
        type: 'weighted',
        defaultRestSeconds: 120,
      });
      post.flush({
        id: 60,
        name: 'Landmine press',
        type: 'weighted',
        defaultRestSeconds: 120,
        custom: true,
      });
    });

    it('resolves to the saved exercise and holds it under its new id', async () => {
      loaded([bench]);

      const created = exercises.create({
        name: 'Sled push',
        type: 'weighted',
        defaultRestSeconds: null,
      });
      const saved: Exercise = {
        id: 61,
        name: 'Sled push',
        type: 'weighted',
        defaultRestSeconds: null,
        custom: true,
      };
      api.expectOne('/api/exercises').flush(saved);

      expect(await created).toEqual(saved);
      expect(exercises.all()).toEqual([bench, saved]);
    });

    it('says a name is taken when the server refuses it, and takes the exercise out', async () => {
      loaded([bench]);

      const created = exercises.create({
        name: 'Zercher squat',
        type: 'weighted',
        defaultRestSeconds: null,
      });
      api.expectOne('/api/exercises').flush(null, { status: 409, statusText: 'Conflict' });

      expect(await created).toBeUndefined();
      expect(names()).toEqual(['Bench press']);
      expect(toasts.current()).toMatchObject({
        kind: 'failure',
        message: "There's already an exercise called Zercher squat.",
      });
    });

    it('rolls back with a connection message when the save fails', async () => {
      loaded([bench]);

      const created = exercises.create({
        name: 'Zercher squat',
        type: 'weighted',
        defaultRestSeconds: null,
      });
      api.expectOne('/api/exercises').error(new ProgressEvent('offline'));

      expect(await created).toBeUndefined();
      expect(names()).toEqual(['Bench press']);
      expect(toasts.current()?.message).toContain('Check your connection');
    });

    it("doesn't let a reload that answers late wipe out an exercise created meanwhile", async () => {
      loaded([bench]);
      exercises.load();
      exercises.create({ name: 'Sled push', type: 'weighted', defaultRestSeconds: null });

      api.expectOne({ method: 'GET', url: '/api/exercises' }).flush([bench]);

      expect(names()).toEqual(['Bench press', 'Sled push']);
      api.expectOne({ method: 'POST', url: '/api/exercises' }).flush({
        id: 61,
        name: 'Sled push',
        type: 'weighted',
        defaultRestSeconds: null,
        custom: true,
      });
      await settle();
    });
  });

  it('keeps the catalog from a first load that answers after an exercise was created', async () => {
    exercises.load();
    exercises.create({ name: 'Sled push', type: 'weighted', defaultRestSeconds: null });

    api.expectOne({ method: 'GET', url: '/api/exercises' }).flush([bench, pullUp]);

    expect(names()).toEqual(['Bench press', 'Pull-up', 'Sled push']);
    api.expectOne({ method: 'POST', url: '/api/exercises' }).flush({
      id: 61,
      name: 'Sled push',
      type: 'weighted',
      defaultRestSeconds: null,
      custom: true,
    });
    await settle();
  });

  describe('edit', () => {
    it('shows the change at once, keeps name order, and puts it', async () => {
      loaded([bench, pullUp, ringDip]);

      exercises.edit(ringDip, {
        name: 'Archer push-up',
        type: 'bodyweight',
        defaultRestSeconds: 60,
      });

      expect(names()).toEqual(['Archer push-up', 'Bench press', 'Pull-up']);
      const put = api.expectOne({ method: 'PUT', url: '/api/exercises/50' });
      expect(put.request.body).toEqual({
        name: 'Archer push-up',
        type: 'bodyweight',
        defaultRestSeconds: 60,
      });
      put.flush({ ...ringDip, name: 'Archer push-up', defaultRestSeconds: 60 });
      await settle();
    });

    it('undoes an edit by putting the old fields back', async () => {
      loaded([ringDip]);
      exercises.edit(ringDip, { name: 'Ring dips', type: 'weighted', defaultRestSeconds: null });
      api
        .expectOne('/api/exercises/50')
        .flush({ ...ringDip, name: 'Ring dips', type: 'weighted', defaultRestSeconds: null });
      await settle();

      toasts.undo();

      expect(exercises.all()).toEqual([ringDip]);
      const put = api.expectOne({ method: 'PUT', url: '/api/exercises/50' });
      expect(put.request.body).toEqual({
        name: 'Ring dip',
        type: 'bodyweight',
        defaultRestSeconds: 90,
      });
      put.flush(ringDip);
      await settle();
    });

    it('rolls a failed edit back', async () => {
      loaded([ringDip]);

      const edited = exercises.edit(ringDip, {
        name: 'Ring dips',
        type: 'bodyweight',
        defaultRestSeconds: 90,
      });
      api.expectOne('/api/exercises/50').error(new ProgressEvent('offline'));
      await edited;

      expect(exercises.all()).toEqual([ringDip]);
      expect(toasts.current()?.kind).toBe('failure');
    });
  });

  it("forgets the user's exercises when their session ends, so the next user never sees them", () => {
    loaded([bench, ringDip]);

    TestBed.inject(Session).ended();
    TestBed.tick();

    expect(exercises.all()).toEqual([]);
    expect(exercises.loaded()).toBe(false);
  });
});
