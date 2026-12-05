import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApiHttpClient } from '../app.config';
import { routes } from '../app.routes';
import { Device } from '../device';

/** The Profile tab at /profile, with the API faked at the HTTP boundary and the device's day fixed. */
describe('Profile', () => {
  let api: HttpTestingController;

  /** As GET /api/profile returns it: metric, as stored. */
  const stored = {
    displayUnits: 'imperial',
    heightCm: 180.3,
    timeZone: 'America/New_York',
    calorieGoal: 2400,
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

  async function open(profile: object = stored) {
    const harness = await RouterTestingHarness.create('/profile');
    api.expectOne('/api/profile').flush(profile);
    await settle(harness);
    return harness;
  }

  async function settle(harness: RouterTestingHarness) {
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  function field(page: HTMLElement, testId: string) {
    const element = page.querySelector<HTMLInputElement & HTMLSelectElement>(
      `[data-testid="${testId}"]`,
    );
    if (!element) throw new Error(`No field ${testId}`);
    return element;
  }

  /** Types into a field the way a user does, so the form sees an input event. */
  function type(page: HTMLElement, testId: string, value: string) {
    const element = field(page, testId);
    element.value = value;
    element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  function click(page: HTMLElement, testId: string) {
    field(page, testId).click();
  }

  it("shows the saved profile in the user's units", async () => {
    const harness = await open();
    const page = harness.routeNativeElement as HTMLElement;

    expect(field(page, 'units-imperial').checked).toBe(true);
    expect(field(page, 'height-feet').value).toBe('5');
    expect(field(page, 'height-inches').value).toBe('11');
    expect(field(page, 'calorie-goal').value).toBe('2400');
    expect(field(page, 'protein-target').value).toBe('180');
    expect(field(page, 'time-zone').value).toBe('America/New_York');
  });

  it("saves edits in metric, with a goal change effective from the device's today", async () => {
    const harness = await open();
    const page = harness.routeNativeElement as HTMLElement;

    type(page, 'height-feet', '6');
    type(page, 'height-inches', '0');
    type(page, 'calorie-goal', '2100');
    await settle(harness);
    click(page, 'save');

    const request = api.expectOne('/api/profile');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      displayUnits: 'imperial',
      heightCm: 182.9,
      timeZone: 'America/New_York',
      calorieGoal: 2100,
      proteinTargetG: 180,
      localDate: '2026-12-10',
    });
    request.flush({ ...stored, heightCm: 182.9, calorieGoal: 2100 });
    const after = await settle(harness);

    expect(after.querySelector('[data-testid="profile-saved"]')).not.toBeNull();
    expect(field(after, 'calorie-goal').value).toBe('2100');
  });

  it('carries the height over when switching units', async () => {
    const harness = await open();
    let page = harness.routeNativeElement as HTMLElement;

    type(page, 'height-feet', '6');
    type(page, 'height-inches', '0');
    click(page, 'units-metric');
    page = await settle(harness);
    expect(field(page, 'height-cm').value).toBe('182.9');

    type(page, 'height-cm', '170');
    click(page, 'units-imperial');
    page = await settle(harness);
    expect(field(page, 'height-feet').value).toBe('5');
    expect(field(page, 'height-inches').value).toBe('7');
  });

  it('clears the protein target when the field is emptied', async () => {
    const harness = await open();
    const page = harness.routeNativeElement as HTMLElement;

    type(page, 'protein-target', '');
    await settle(harness);
    click(page, 'save');

    expect(api.expectOne('/api/profile').request.body.proteinTargetG).toBeNull();
  });

  it('says so when saving fails, and never claims it saved', async () => {
    const harness = await open();
    const page = harness.routeNativeElement as HTMLElement;

    type(page, 'calorie-goal', '2100');
    await settle(harness);
    click(page, 'save');
    api.expectOne('/api/profile').flush(null, { status: 500, statusText: 'Server Error' });
    const after = await settle(harness);

    expect(after.querySelector('[data-testid="profile-error"]')?.textContent).toContain(
      "Couldn't save",
    );
    expect(after.querySelector('[data-testid="profile-saved"]')).toBeNull();
    expect(field(after, 'calorie-goal').value).toBe('2100');
  });

  it('says so when the profile cannot be loaded', async () => {
    const harness = await RouterTestingHarness.create('/profile');
    api.expectOne('/api/profile').flush(null, { status: 500, statusText: 'Server Error' });
    const page = await settle(harness);

    expect(page.querySelector('[data-testid="profile-load-error"]')).not.toBeNull();
  });
});
