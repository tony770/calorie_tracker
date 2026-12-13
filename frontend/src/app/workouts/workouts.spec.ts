import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApiHttpClient } from '../app.config';
import { routes } from '../app.routes';

/** The Workouts tab at /workouts holds the exercise catalog until ticket 10 (user story 45). */
describe('Workouts', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideApiHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
  });

  it('lists the exercises to browse, without picking one', async () => {
    const harness = await RouterTestingHarness.create('/workouts');
    TestBed.inject(HttpTestingController)
      .expectOne('/api/exercises')
      .flush([
        { id: 1, name: 'Bench press', type: 'weighted', defaultRestSeconds: null, custom: false },
      ]);
    harness.detectChanges();
    const page = harness.routeNativeElement as HTMLElement;

    expect(page.querySelector('[data-testid="exercise-row-name"]')?.textContent).toBe(
      'Bench press',
    );
    expect(page.querySelector('[data-testid="exercise-row"] button')).toBeNull();
  });
});
