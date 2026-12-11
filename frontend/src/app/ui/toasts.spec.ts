import { Toasts } from './toasts';

/** The undo toast (user story 37): undo instead of "are you sure?". Timers are faked. */
describe('Toasts', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows a message with undo for about 5 seconds, then hides it', () => {
    const toasts = new Toasts();

    toasts.show('Food log deleted', () => {});

    expect(toasts.current()?.message).toBe('Food log deleted');
    vi.advanceTimersByTime(4999);
    expect(toasts.current()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(toasts.current()).toBeNull();
  });

  it('undoes once and hides the toast', () => {
    const toasts = new Toasts();
    const undo = vi.fn();
    toasts.show('Food log deleted', undo);

    toasts.undo();
    toasts.undo();

    expect(undo).toHaveBeenCalledTimes(1);
    expect(toasts.current()).toBeNull();
  });

  it('cannot undo once the toast has gone', () => {
    const toasts = new Toasts();
    const undo = vi.fn();
    toasts.show('Food log deleted', undo);
    vi.advanceTimersByTime(5000);

    toasts.undo();

    expect(undo).not.toHaveBeenCalled();
  });

  it('replaces the toast on a new delete, giving the new one its full time', () => {
    const toasts = new Toasts();
    const undoFirst = vi.fn();
    const undoSecond = vi.fn();
    toasts.show('Food log deleted', undoFirst);
    vi.advanceTimersByTime(3000);

    toasts.show('Weigh-in deleted', undoSecond);
    vi.advanceTimersByTime(2000);

    // The first toast's 5 seconds are up, but the second toast is still shown…
    expect(toasts.current()?.message).toBe('Weigh-in deleted');
    // …and undo applies to the newest delete only.
    toasts.undo();
    expect(undoSecond).toHaveBeenCalledTimes(1);
    expect(undoFirst).not.toHaveBeenCalled();
  });

  it('shows a failure message without undo, for the same time', () => {
    const toasts = new Toasts();

    toasts.fail("Couldn't save your weigh-in");

    expect(toasts.current()).toMatchObject({
      message: "Couldn't save your weigh-in",
      kind: 'failure',
      undoable: false,
    });
    vi.advanceTimersByTime(5000);
    expect(toasts.current()).toBeNull();
  });

  it('a failure replaces an undo toast, so the failed change can no longer be undone', () => {
    const toasts = new Toasts();
    const undo = vi.fn();
    toasts.show('Weigh-in saved', undo);

    toasts.fail("Couldn't save your weigh-in");
    toasts.undo();

    expect(undo).not.toHaveBeenCalled();
  });
});
