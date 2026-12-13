import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Optimistic } from './optimistic';
import { Toasts } from './ui/toasts';

/** A request the test answers when it chooses, standing in for the server. */
function pendingRequest<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/**
 * The optimistic update layer (user stories 34, 35, 37): local state changes before the server
 * answers, a failed save is rolled back with a message, and a saved change offers undo. Tested with
 * a list of weights as the local state and a fake request.
 */
describe('Optimistic', () => {
  let optimistic: Optimistic;
  let toasts: Toasts;
  const weights = signal<number[]>([]);

  beforeEach(() => {
    vi.useFakeTimers();
    optimistic = TestBed.inject(Optimistic);
    toasts = TestBed.inject(Toasts);
    weights.set([80]);
  });
  afterEach(() => vi.useRealTimers());

  /** Adds a weight locally; the request is the given one. */
  function addWeight(weight: number, request: Promise<unknown>) {
    return optimistic.run({
      apply: () => weights.update((list) => [...list, weight]),
      revert: () => weights.update((list) => list.filter((w) => w !== weight)),
      send: () => request,
      failureMessage: "Couldn't save your weigh-in",
    });
  }

  it('changes local state before the server answers', () => {
    const request = pendingRequest<void>();

    addWeight(79.6, request.promise);

    expect(weights()).toEqual([80, 79.6]);
  });

  it('rolls the change back and says so when the save fails', async () => {
    const request = pendingRequest<void>();
    const saved = addWeight(79.6, request.promise);

    request.reject(new Error('offline'));
    await saved;

    expect(weights()).toEqual([80]);
    expect(toasts.current()).toMatchObject({
      kind: 'failure',
      message: "Couldn't save your weigh-in",
    });
  });

  it('words the failure from the error when the change says how', async () => {
    const request = pendingRequest<void>();
    const saved = optimistic.run({
      apply: () => weights.update((list) => [...list, 79.6]),
      revert: () => weights.update((list) => list.filter((w) => w !== 79.6)),
      send: () => request.promise,
      failureMessage: (error) => `Refused: ${(error as Error).message}`,
    });

    request.reject(new Error('name taken'));
    await saved;

    expect(weights()).toEqual([80]);
    expect(toasts.current()).toMatchObject({ kind: 'failure', message: 'Refused: name taken' });
  });

  describe('undo', () => {
    /** Adds a weight with undo; the server answers with the saved weight's id. */
    function addWeightWithUndo(
      weight: number,
      request: Promise<{ id: number }>,
      undoRequest: Promise<void>,
    ) {
      return optimistic.run({
        apply: () => weights.update((list) => [...list, weight]),
        revert: () => weights.update((list) => list.filter((w) => w !== weight)),
        send: () => request,
        failureMessage: "Couldn't save your weigh-in",
        undo: (saved) => ({
          message: `Weigh-in ${saved.id} saved`,
          change: {
            apply: () => weights.update((list) => list.filter((w) => w !== weight)),
            revert: () => weights.update((list) => [...list, weight]),
            send: () => undoRequest,
            failureMessage: "Couldn't undo your weigh-in",
          },
        }),
      });
    }

    it('offers undo once the change has saved, using what the server answered', async () => {
      await addWeightWithUndo(79.6, Promise.resolve({ id: 7 }), pendingRequest<void>().promise);

      expect(toasts.current()).toMatchObject({ message: 'Weigh-in 7 saved', undoable: true });
    });

    it('offers no undo while the save is still on its way', () => {
      addWeightWithUndo(
        79.6,
        pendingRequest<{ id: number }>().promise,
        pendingRequest<void>().promise,
      );

      expect(toasts.current()).toBeNull();
    });

    it('undoes locally at once, before the server answers the undo', async () => {
      const undoRequest = pendingRequest<void>();
      await addWeightWithUndo(79.6, Promise.resolve({ id: 7 }), undoRequest.promise);

      toasts.undo();

      expect(weights()).toEqual([80]);
    });

    it('puts the change back and says so when the undo fails', async () => {
      const undoRequest = pendingRequest<void>();
      await addWeightWithUndo(79.6, Promise.resolve({ id: 7 }), undoRequest.promise);
      toasts.undo();

      undoRequest.reject(new Error('offline'));
      // Lets the rejection reach the layer without moving the clock (the toast would time out).
      await vi.advanceTimersByTimeAsync(0);

      expect(weights()).toEqual([80, 79.6]);
      expect(toasts.current()).toMatchObject({
        kind: 'failure',
        message: "Couldn't undo your weigh-in",
      });
    });
  });
});
