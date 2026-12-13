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

  let harness: RouterTestingHarness;

  /** A metric user who weighed in yesterday, as GET /api/weigh-ins returns it. */
  const weighedInYesterday = [{ id: 1, localDate: '2026-12-09', weightKg: 80.2 }];

  /**
   * Opens Home and answers its requests: the dashboard for the device's today, the profile (for
   * display units) and the weigh-ins.
   */
  async function open(
    answer: (request: ReturnType<HttpTestingController['expectOne']>) => void,
    { units = 'metric', weighIns = weighedInYesterday as typeof weighedInYesterday | 'fails' } = {},
  ) {
    harness = await RouterTestingHarness.create('/');
    TestBed.tick();
    answer(api.expectOne('/api/dashboard?localDate=2026-12-10'));
    api.expectOne('/api/profile').flush({ displayUnits: units });
    const weighInsRequest = api.expectOne('/api/weigh-ins');
    if (weighIns === 'fails') {
      weighInsRequest.flush(null, { status: 500, statusText: 'Server Error' });
    } else {
      weighInsRequest.flush(weighIns);
      api.expectOne('/api/weight-trend?localDate=2026-12-10').flush({
        points: [...weighIns].reverse().map((weighIn) => ({ ...weighIn, trendKg: 80.4 })),
        change7Kg: -0.3,
        change30Kg: null,
      });
    }
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  /** Taps the element with this test id and redraws. */
  function tap(page: HTMLElement, testId: string) {
    const element = page.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
    if (!element) throw new Error(`No element ${testId}`);
    element.click();
    harness.detectChanges();
  }

  /** Presses a digit on the on-screen keypad. */
  function pressKey(page: HTMLElement, digit: string) {
    const key = [...page.querySelectorAll<HTMLElement>('app-keypad button')].find(
      (button) => button.textContent!.trim() === digit,
    );
    if (!key) throw new Error(`No key ${digit}`);
    key.click();
    harness.detectChanges();
  }

  /** Taps a button by its accessible name, such as "Increase weight". */
  function tapLabelled(page: HTMLElement, label: string) {
    const button = page.querySelector<HTMLElement>(`button[aria-label="${label}"]`);
    if (!button) throw new Error(`No button ${label}`);
    button.click();
    harness.detectChanges();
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
    expect(page.querySelector('button[data-testid="weigh-in"]')).not.toBeNull();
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

  describe('weighing in (user stories 38, 39, 43)', () => {
    it("shows the latest weigh-in in the user's units", async () => {
      const page = await open((request) => request.flush(emptyDay), { units: 'imperial' });

      expect(text(page, 'latest-weight')).toBe('Weight 176.8 lb · Dec 9');
    });

    it('shows the mini trend chart, with the trend in words, leading to Progress', async () => {
      const page = await open((request) => request.flush(emptyDay));

      const card = page.querySelector<HTMLAnchorElement>('[data-testid="weight-trend"]');
      expect(card?.getAttribute('href')).toBe('/progress');
      expect(text(page, 'trend-caption')).toBe('Trend 80.4 kg · −0.3 kg this week');
      expect(page.querySelector('[data-testid="weight-trend"] app-trend-chart svg')).not.toBeNull();
    });

    it('says when the trend could not be loaded, and still shows the latest weigh-in', async () => {
      harness = await RouterTestingHarness.create('/');
      TestBed.tick();
      api.expectOne('/api/dashboard?localDate=2026-12-10').flush(emptyDay);
      api.expectOne('/api/profile').flush({ displayUnits: 'metric' });
      api.expectOne('/api/weigh-ins').flush(weighedInYesterday);
      api
        .expectOne('/api/weight-trend?localDate=2026-12-10')
        .flush(null, { status: 500, statusText: 'Server Error' });
      await harness.fixture.whenStable();
      harness.detectChanges();
      const page = harness.routeNativeElement as HTMLElement;

      expect(text(page, 'trend-error')).toContain("Can't load your trend");
      expect(text(page, 'latest-weight')).toBe('Weight 80.2 kg · Dec 9');
    });

    it('opens a quick entry prefilled with the latest weigh-in', async () => {
      const page = await open((request) => request.flush(emptyDay));

      tap(page, 'weigh-in');

      expect(text(page, 'weigh-in-sheet', 'output')).toBe('80.2');
    });

    it('saves with one more tap, showing the new weight before the server answers', async () => {
      const page = await open((request) => request.flush(emptyDay));

      tap(page, 'weigh-in');
      tap(page, 'save-weigh-in');

      expect(text(page, 'latest-weight')).toBe('Weight 80.2 kg · today');
      expect(page.querySelector('[data-testid="weigh-in-sheet"]')).toBeNull();
      const request = api.expectOne({ method: 'POST', url: '/api/weigh-ins' });
      expect(request.request.body).toMatchObject({ localDate: '2026-12-10', weightKg: 80.2 });
    });

    it('steps by 0.1 kg for metric users', async () => {
      const page = await open((request) => request.flush(emptyDay));

      tap(page, 'weigh-in');
      tapLabelled(page, 'Increase weight');

      expect(text(page, 'weigh-in-sheet', 'output')).toBe('80.3');
    });

    it('steps by 0.2 lb for imperial users, and saves kg', async () => {
      const page = await open((request) => request.flush(emptyDay), { units: 'imperial' });

      tap(page, 'weigh-in');
      tapLabelled(page, 'Decrease weight');
      expect(text(page, 'weigh-in-sheet', 'output')).toBe('176.6');
      tap(page, 'save-weigh-in');

      // 176.6 lb in kg, to the gram (ADR-0009).
      expect(api.expectOne('/api/weigh-ins').request.body).toMatchObject({ weightKg: 80.104 });
    });

    it('takes a typed weight from the keypad', async () => {
      const page = await open((request) => request.flush(emptyDay));

      tap(page, 'weigh-in');
      tap(page, 'type-weight');
      for (const key of ['7', '9']) pressKey(page, key);
      tap(page, 'save-weigh-in');

      expect(api.expectOne('/api/weigh-ins').request.body).toMatchObject({ weightKg: 79 });
    });

    it('says before saving that a weigh-in on the same date will be replaced', async () => {
      const page = await open((request) => request.flush(emptyDay), {
        weighIns: [{ id: 1, localDate: '2026-12-10', weightKg: 80.2 }],
      });

      tap(page, 'weigh-in');

      expect(text(page, 'weigh-in-replaces')).toBe("Replaces today's 80.2 kg");
    });

    it('can weigh in for a past date', async () => {
      const page = await open((request) => request.flush(emptyDay));
      tap(page, 'weigh-in');

      const date = page.querySelector<HTMLInputElement>('[data-testid="weigh-in-date"]')!;
      expect(date.max).toBe('2026-12-10');
      date.value = '2026-12-09';
      date.dispatchEvent(new Event('change'));
      harness.detectChanges();
      expect(text(page, 'weigh-in-replaces')).toBe('Replaces the 80.2 kg on Dec 9');
      tap(page, 'save-weigh-in');

      expect(api.expectOne('/api/weigh-ins').request.body).toMatchObject({
        localDate: '2026-12-09',
      });
    });

    it("says so when the weigh-ins can't be loaded, rather than leaving Weigh in dead", async () => {
      const page = await open((request) => request.flush(emptyDay), { weighIns: 'fails' });

      expect(text(page, 'weigh-ins-error')).toContain("Can't load your weigh-ins");
      expect(page.querySelector<HTMLButtonElement>('[data-testid="weigh-in"]')!.disabled).toBe(
        true,
      );
    });

    it('closes without saving on Cancel', async () => {
      const page = await open((request) => request.flush(emptyDay));

      tap(page, 'weigh-in');
      tap(page, 'cancel-weigh-in');

      expect(page.querySelector('[data-testid="weigh-in-sheet"]')).toBeNull();
      api.expectNone('/api/weigh-ins');
    });
  });
});
