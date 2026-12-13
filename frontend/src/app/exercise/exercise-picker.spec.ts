import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideApiHttpClient } from '../app.config';
import { ExercisePicker } from './exercise-picker';
import { Exercise } from './exercises';

/**
 * The exercise picker (user stories 45, 46, 48) with the API faked at the HTTP boundary. Matching
 * itself is specified in exercise-match.spec.ts; this checks what the user sees and sends.
 */
describe('ExercisePicker', () => {
  let api: HttpTestingController;
  let fixture: ComponentFixture<ExercisePicker>;
  let page: HTMLElement;
  let picked: Exercise[];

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
  });
  afterEach(() => {
    api.verify();
    vi.useRealTimers();
  });

  function open({ pickable = true } = {}) {
    fixture = TestBed.createComponent(ExercisePicker);
    fixture.componentRef.setInput('pickable', pickable);
    picked = [];
    fixture.componentInstance.picked.subscribe((exercise) => picked.push(exercise));
    api.expectOne('/api/exercises').flush([bench, ringDip, pullUp]);
    fixture.detectChanges();
    page = fixture.nativeElement;
  }

  const settle = async () => {
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  };

  function type(testId: string, text: string) {
    const input = find<HTMLInputElement>(`[data-testid="${testId}"]`);
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function find<T extends HTMLElement>(selector: string): T {
    const element = page.querySelector<T>(selector);
    if (!element) throw new Error(`No element ${selector}`);
    return element;
  }

  function tap(selector: string) {
    find(selector).click();
    fixture.detectChanges();
  }

  const rowNames = () =>
    [...page.querySelectorAll('[data-testid="exercise-row-name"]')].map((el) => el.textContent);

  it('lists the whole catalog, then narrows it as the user types', () => {
    open();
    expect(rowNames()).toEqual(['Bench press', 'Ring dip', 'Pull-up']);

    type('exercise-search', 'pu');

    expect(rowNames()).toEqual(['Pull-up']);
  });

  it('picks an exercise on tap', () => {
    open();
    type('exercise-search', 'bench');

    tap('[data-testid="exercise-row"] button');

    expect(picked).toEqual([bench]);
  });

  it('marks the user’s own exercises and their type', () => {
    open();

    expect(page.textContent).toContain('Bodyweight · yours');
  });

  it('offers no "create" for a name the catalog already has, in any case', () => {
    open();
    type('exercise-search', 'BENCH PRESS');

    expect(page.querySelector('[data-testid="create-exercise"]')).toBeNull();
  });

  it('creates the typed name as a new exercise, then picks it once saved', async () => {
    open();
    type('exercise-search', 'zercher squat');
    tap('[data-testid="create-exercise"]');

    expect(find<HTMLInputElement>('[data-testid="exercise-name"]').value).toBe('zercher squat');
    type('exercise-name', 'Zercher squat');
    tap('[data-testid="exercise-type-weighted"] input');
    for (let i = 0; i < 8; i++) tap('[data-testid="rest-longer"]');
    expect(find('[data-testid="exercise-rest"]').textContent).toBe('2:00');
    tap('[data-testid="save-exercise"]');

    const post = api.expectOne({ method: 'POST', url: '/api/exercises' });
    expect(post.request.body).toEqual({
      name: 'Zercher squat',
      type: 'weighted',
      defaultRestSeconds: 120,
    });
    const saved = { id: 70, ...post.request.body, custom: true };
    post.flush(saved);
    await settle();

    expect(picked).toEqual([saved]);
  });

  it('leaves the rest time at the default unless the user sets one', () => {
    open();
    type('exercise-search', 'Sled push');
    tap('[data-testid="create-exercise"]');

    expect(find('[data-testid="exercise-rest"]').textContent).toBe('Default (2:00)');
    tap('[data-testid="exercise-type-dumbbell"] input');
    tap('[data-testid="save-exercise"]');

    const post = api.expectOne('/api/exercises');
    expect(post.request.body).toEqual({
      name: 'Sled push',
      type: 'dumbbell',
      defaultRestSeconds: null,
    });
    post.flush({ id: 71, ...post.request.body, custom: true });
  });

  it('says a name is taken before saving, and won’t save it', () => {
    open();
    type('exercise-search', 'Bench');
    tap('[data-testid="create-exercise"]');

    type('exercise-name', ' bench  press ');

    expect(find('[data-testid="exercise-name-problem"]').textContent).toContain(
      'already an exercise called bench press',
    );
    expect(find<HTMLButtonElement>('[data-testid="save-exercise"]').disabled).toBe(true);
  });

  it('edits the user’s own exercise: type and rest time', async () => {
    open();
    tap('[data-testid="edit-exercise"]');

    expect(find<HTMLInputElement>('[data-testid="exercise-name"]').value).toBe('Ring dip');
    expect(find('[data-testid="exercise-rest"]').textContent).toBe('1:30');
    tap('[data-testid="exercise-type-weighted"] input');
    tap('[data-testid="rest-shorter"]');
    tap('[data-testid="save-exercise"]');

    const put = api.expectOne({ method: 'PUT', url: '/api/exercises/50' });
    expect(put.request.body).toEqual({
      name: 'Ring dip',
      type: 'weighted',
      defaultRestSeconds: 75,
    });
    put.flush({ ...ringDip, type: 'weighted', defaultRestSeconds: 75 });
    await settle();
    expect(picked).toEqual([]);
  });

  it('offers no edit for global exercises', () => {
    open();

    expect(page.querySelectorAll('[data-testid="edit-exercise"]')).toHaveLength(1);
  });

  it('says when the catalog could not be loaded, and tries again on request', () => {
    fixture = TestBed.createComponent(ExercisePicker);
    api.expectOne('/api/exercises').flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    page = fixture.nativeElement;

    tap('[data-testid="retry-exercises"]');
    api.expectOne('/api/exercises').flush([bench]);
    fixture.detectChanges();

    expect(rowNames()).toEqual(['Bench press']);
    expect(page.querySelector('[data-testid="exercises-load-failed"]')).toBeNull();
  });

  it('only browses when not pickable: rows are not buttons', () => {
    open({ pickable: false });

    expect(page.querySelector('[data-testid="exercise-row"] button.pick')).toBeNull();
  });
});
