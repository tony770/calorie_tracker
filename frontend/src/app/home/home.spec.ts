import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApiHttpClient } from '../app.config';
import { routes } from '../app.routes';
import { Device } from '../device';

/** The Home tab at /, with the API faked at the HTTP boundary and the device's day fixed. */
describe('Home', () => {
  let api: HttpTestingController;

  /** As GET /api/dashboard returns it for a day with nothing logged. */
  const emptyDay = {
    localDate: '2026-12-10',
    calorieGoal: 2400,
    eaten: 0,
    burned: 0,
    remaining: 2400,
    proteinG: 0,
    proteinTargetG: 180,
  };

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
            today: () => '2026-12-10',
          } satisfies Partial<Device>,
        },
      ],
    });
    api = TestBed.inject(HttpTestingController);
  });

  /** Opens Home and answers its dashboard request for the device's today. */
  async function open(answer: (request: ReturnType<HttpTestingController['expectOne']>) => void) {
    const harness = await RouterTestingHarness.create('/');
    TestBed.tick();
    answer(api.expectOne('/api/dashboard?localDate=2026-12-10'));
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  /** The text of an element, or of the part of it matched by `inside`, with spacing collapsed. */
  function text(page: HTMLElement, testId: string, inside = '') {
    const element = page.querySelector(`[data-testid="${testId}"] ${inside}`);
    if (!element) throw new Error(`No element ${testId} ${inside}`);
    return element.textContent!.replace(/\s+/g, ' ').trim();
  }

  /** The value shown with a stat's label, such as "1,250" for Eaten. */
  function stat(page: HTMLElement, name: string) {
    return text(page, `stat-${name}`, 'dd');
  }

  it("shows today's goal as remaining when nothing is logged", async () => {
    const page = await open((request) => request.flush(emptyDay));

    // The ring's screen-reader label carries the real values, never the animated ones.
    expect(text(page, 'home')).toContain('2,400 of 2,400 remaining');
  });

  it('shows eaten, burned as an estimate, and protein against its target', async () => {
    const page = await open((request) =>
      request.flush({ ...emptyDay, eaten: 1250, burned: 310, remaining: 1460, proteinG: 92 }),
    );

    expect(stat(page, 'eaten')).toBe('1,250');
    expect(stat(page, 'burned')).toBe('≈ 310');
    expect(stat(page, 'protein')).toBe('92 / 180 g');
  });

  it('shows protein on its own when there is no target', async () => {
    const page = await open((request) =>
      request.flush({ ...emptyDay, proteinG: 40, proteinTargetG: null }),
    );

    expect(stat(page, 'protein')).toBe('40 g');
  });

  it('offers the three one-tap actions', async () => {
    const page = await open((request) => request.flush(emptyDay));

    const link = (testId: string) =>
      page.querySelector<HTMLAnchorElement>(`[data-testid="${testId}"]`)?.getAttribute('href');
    expect(link('add-food')).toBe('/diary');
    expect(link('start-workout')).toBe('/workouts');
    expect(link('weigh-in')).toBe('/progress');
    expect(text(page, 'add-food')).toBe('+ Food');
  });

  it("says so when today's numbers can't be loaded", async () => {
    const page = await open((request) =>
      request.flush(null, { status: 500, statusText: 'Server Error' }),
    );

    expect(page.querySelector('[data-testid="home-error"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="stat-eaten"]')).toBeNull();
  });

  it("points to Profile when there is no goal yet on the device's date", async () => {
    // The device's day can fall before the first goal, e.g. after flying west on sign-up day.
    const page = await open((request) =>
      request.flush(null, { status: 404, statusText: 'Not Found' }),
    );

    expect(text(page, 'home-no-goal')).toContain('No calorie goal for today yet');
    expect(page.querySelector('[data-testid="home-no-goal"] a')?.getAttribute('href')).toBe(
      '/profile',
    );
    expect(page.querySelector('[data-testid="home-error"]')).toBeNull();
  });
});
