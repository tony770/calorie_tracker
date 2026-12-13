import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApiHttpClient } from '../app.config';
import { routes } from '../app.routes';
import { Device } from '../device';
import { Toasts } from '../ui/toasts';

/**
 * The Progress tab at /progress (user stories 40–42), with the API faked at the HTTP boundary and
 * the device's day fixed. The chart's drawing is checked by eye; its geometry has its own spec.
 */
describe('Progress', () => {
  let api: HttpTestingController;
  let harness: RouterTestingHarness;

  const TODAY = '2026-12-10';
  const dec3 = { id: 1, localDate: '2026-12-03', weightKg: 81 };
  const dec9 = { id: 2, localDate: '2026-12-09', weightKg: 80.2 };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideApiHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        {
          provide: Device,
          useValue: {
            now: () => new Date('2026-12-10T15:00:00Z'),
            timeZone: () => 'America/New_York',
            today: () => TODAY,
          } satisfies Partial<Device>,
        },
      ],
    });
    api = TestBed.inject(HttpTestingController);
  });

  /** Opens Progress and answers its requests: the profile, the weigh-ins and the trend. */
  async function open({
    units = 'metric',
    weighIns = [dec9, dec3],
    change7Kg = -0.6 as number | null,
  } = {}) {
    harness = await RouterTestingHarness.create('/progress');
    TestBed.tick();
    api.expectOne('/api/profile').flush({ displayUnits: units });
    api.expectOne('/api/weigh-ins').flush(weighIns);
    api.expectOne(`/api/weight-trend?localDate=${TODAY}`).flush({
      points: [...weighIns]
        .reverse()
        .map((weighIn, i) => ({ ...weighIn, trendKg: 80.9 - i * 0.6 })),
      change7Kg,
      change30Kg: null,
    });
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  function tap(page: HTMLElement, selector: string) {
    const element = page.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`No element ${selector}`);
    element.click();
    harness.detectChanges();
  }

  function text(page: HTMLElement, testId: string) {
    const element = page.querySelector(`[data-testid="${testId}"]`);
    if (!element) throw new Error(`No element ${testId}`);
    return element.textContent!.replace(/\s+/g, ' ').trim();
  }

  /** Each weigh-in row as its date and weight, such as "Dec 9 80.2 kg". */
  const rows = (page: HTMLElement) =>
    [...page.querySelectorAll('[data-testid="weigh-in-row"]')].map(
      (row) =>
        `${row.querySelector('[data-testid="weigh-in-date"]')!.textContent!.trim()} ${row.querySelector('[data-testid="weigh-in-weight"]')!.textContent!.trim()}`,
    );

  /** A change's value, such as "−1.3 lb" for change-7. */
  const change = (page: HTMLElement, testId: string) =>
    page
      .querySelector(`[data-testid="${testId}"] [data-testid="change-value"]`)!
      .textContent!.trim();

  it("shows the trend weight and how it changed, in the user's units", async () => {
    const page = await open({ units: 'imperial' });

    // The latest trend point is 80.3 kg: 177 lb. A 0.6 kg drop is 1.3 lb.
    expect(text(page, 'trend-weight')).toBe('177 lb');
    expect(change(page, 'change-7')).toBe('−1.3 lb');
    // Nothing goes back 30 days yet.
    expect(change(page, 'change-30')).toBe('—');
  });

  it('lists the weigh-ins, newest first', async () => {
    const page = await open();

    expect(rows(page)).toEqual(['Dec 9 80.2 kg', 'Dec 3 81 kg']);
  });

  it('edits a weigh-in from the list, saving its new weight in kg', async () => {
    const page = await open();

    tap(page, '[data-testid="weigh-in-row"] [data-testid="edit-weigh-in"]');
    expect(text(page, 'weigh-in-sheet')).toContain('Edit Dec 9');
    tap(page, 'button[aria-label="Increase weight"]');
    tap(page, '[data-testid="save-weigh-in"]');

    const request = api.expectOne({ method: 'PUT', url: '/api/weigh-ins/2' });
    expect(request.request.body).toEqual({ weightKg: 80.3 });
    expect(rows(page)).toEqual(['Dec 9 80.3 kg', 'Dec 3 81 kg']);
  });

  it('deletes a weigh-in at once, without asking', async () => {
    const page = await open();

    tap(page, '[data-testid="weigh-in-row"]:last-child [data-testid="delete-weigh-in"]');

    expect(rows(page)).toEqual(['Dec 9 80.2 kg']);
    api.expectOne({ method: 'DELETE', url: '/api/weigh-ins/1' });
  });

  it("can't edit or delete a weigh-in until the server has saved it", async () => {
    const page = await open();
    // Undo a delete: the weigh-in comes back at once, but has no id until the server answers.
    tap(page, '[data-testid="weigh-in-row"]:last-child [data-testid="delete-weigh-in"]');
    api.expectOne('/api/weigh-ins/1').flush(null, { status: 204, statusText: 'No Content' });
    await new Promise((resolve) => setTimeout(resolve)); // The delete settles; its undo toast shows.
    TestBed.inject(Toasts).undo();
    harness.detectChanges();

    const lastRow = page.querySelector('[data-testid="weigh-in-row"]:last-child')!;
    expect(
      lastRow.querySelector<HTMLButtonElement>('[data-testid="edit-weigh-in"]')!.disabled,
    ).toBe(true);
    expect(
      lastRow.querySelector<HTMLButtonElement>('[data-testid="delete-weigh-in"]')!.disabled,
    ).toBe(true);
    api.expectOne({ method: 'POST', url: '/api/weigh-ins' });
  });

  it('says when the trend could not be loaded', async () => {
    harness = await RouterTestingHarness.create('/progress');
    TestBed.tick();
    api.expectOne('/api/profile').flush({ displayUnits: 'metric' });
    api.expectOne('/api/weigh-ins').flush([dec9]);
    api
      .expectOne(`/api/weight-trend?localDate=${TODAY}`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(text(harness.routeNativeElement as HTMLElement, 'trend-error')).toContain(
      "Can't load your trend",
    );
  });

  it('says how to start when there are no weigh-ins', async () => {
    const page = await open({ weighIns: [], change7Kg: null });

    expect(text(page, 'progress')).toContain('No weigh-ins yet');
  });
});
