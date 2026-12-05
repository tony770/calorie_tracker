import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from '../app';
import { provideRouter } from '@angular/router';
import { provideApiHttpClient } from '../app.config';
import { routes } from '../app.routes';
import { Device } from '../device';

/**
 * Onboarding through the rendered app, with the API faked at the HTTP boundary and the device's clock
 * fixed: 22:30 on 4 Dec in New York, which is already 5 Dec in UTC.
 */
describe('Onboarding', () => {
  let api: HttpTestingController;

  const device: Partial<Device> = {
    now: () => new Date('2026-12-05T03:30:00Z'),
    timeZone: () => 'America/New_York',
    today: () => '2026-12-04',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideApiHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        { provide: Device, useValue: device },
      ],
    });
    api = TestBed.inject(HttpTestingController);
  });

  async function render(me: { onboarded: boolean }) {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    api.expectOne('/api/me').flush({ name: 'Alice', email: 'alice@example.com', ...me });
    TestBed.tick();
    api.match('/api/status').forEach((request) => request.flush({ message: 'All systems go' }));
    return settle(fixture);
  }

  async function settle(fixture: ReturnType<typeof TestBed.createComponent<App>>) {
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  /** Types into a field the way a user does, so the form sees an input event. */
  function type(page: HTMLElement, testId: string, value: string) {
    const field = page.querySelector<HTMLInputElement | HTMLSelectElement>(
      `[data-testid="${testId}"]`,
    );
    if (!field) throw new Error(`No field ${testId}`);
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  function click(page: HTMLElement, testId: string) {
    const element = page.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
    if (!element) throw new Error(`No element ${testId}`);
    element.click();
  }

  it('shows onboarding to a user who has not onboarded', async () => {
    const { page } = await render({ onboarded: false });

    expect(page.querySelector('[data-testid="onboarding"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="signed-in-as"]')).toBeNull();
  });

  it('takes a returning user straight into the app', async () => {
    const { page } = await render({ onboarded: true });

    expect(page.querySelector('[data-testid="onboarding"]')).toBeNull();
    expect(page.querySelector('[data-testid="signed-in-as"]')).not.toBeNull();
  });

  it("saves an imperial onboarding in metric on the device's local date, then enters the app", async () => {
    const { fixture, page } = await render({ onboarded: false });

    click(page, 'units-imperial');
    await settle(fixture);
    type(page, 'weight', '225');
    type(page, 'height-feet', '5');
    type(page, 'height-inches', '11');
    type(page, 'calorie-goal', '2400');
    type(page, 'protein-target', '180');
    await settle(fixture);
    click(page, 'start');

    const request = api.expectOne('/api/onboarding');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      displayUnits: 'imperial',
      weightKg: 102.058,
      heightCm: 180.3,
      calorieGoal: 2400,
      proteinTargetG: 180,
      timeZone: 'America/New_York',
      localDate: '2026-12-04',
      loggedAt: '2026-12-05T03:30:00.000Z',
    });
    request.flush(null, { status: 201, statusText: 'Created' });
    TestBed.tick();
    api.match('/api/status').forEach((status) => status.flush({ message: 'All systems go' }));
    const after = await settle(fixture);

    expect(after.page.querySelector('[data-testid="onboarding"]')).toBeNull();
    expect(after.page.querySelector('[data-testid="signed-in-as"]')).not.toBeNull();
  });

  it('detects the time zone from the device and lets the user change it', async () => {
    const { fixture, page } = await render({ onboarded: false });

    const zone = page.querySelector<HTMLSelectElement>('[data-testid="time-zone"]');
    expect(zone?.value).toBe('America/New_York');

    click(page, 'units-metric');
    await settle(fixture);
    type(page, 'weight', '80.5');
    type(page, 'height-cm', '175');
    type(page, 'calorie-goal', '2200');
    type(page, 'time-zone', 'Europe/Berlin');
    await settle(fixture);
    click(page, 'start');

    expect(api.expectOne('/api/onboarding').request.body).toEqual(
      expect.objectContaining({
        displayUnits: 'metric',
        weightKg: 80.5,
        heightCm: 175,
        proteinTargetG: null,
        timeZone: 'Europe/Berlin',
      }),
    );
  });

  it('keeps the user on onboarding with a message when saving fails', async () => {
    const { fixture, page } = await render({ onboarded: false });
    click(page, 'units-metric');
    await settle(fixture);
    type(page, 'weight', '80');
    type(page, 'height-cm', '175');
    type(page, 'calorie-goal', '2200');
    await settle(fixture);
    click(page, 'start');

    api.expectOne('/api/onboarding').flush(null, { status: 500, statusText: 'Server Error' });
    const after = await settle(fixture);

    expect(after.page.querySelector('[data-testid="onboarding"]')).not.toBeNull();
    expect(after.page.querySelector('[data-testid="onboarding-error"]')?.textContent).toContain(
      "Couldn't save",
    );
    expect(after.page.querySelector<HTMLButtonElement>('[data-testid="start"]')?.disabled).toBe(
      false,
    );
  });

  it('carries the height over when the user switches units', async () => {
    const { fixture, page } = await render({ onboarded: false });

    click(page, 'units-metric');
    await settle(fixture);
    type(page, 'height-cm', '180.3');
    click(page, 'units-imperial');
    await settle(fixture);

    expect(page.querySelector<HTMLInputElement>('[data-testid="height-feet"]')?.value).toBe('5');
    expect(page.querySelector<HTMLInputElement>('[data-testid="height-inches"]')?.value).toBe('11');
  });
});
