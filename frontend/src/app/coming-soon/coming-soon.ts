import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

/**
 * A tab whose screen has not been built yet (Diary, Workouts, Progress). It shows the route's title,
 * so the bottom tabs lead somewhere real until their tickets land.
 */
@Component({
  selector: 'app-coming-soon',
  template: `
    <section data-testid="coming-soon">
      <h2>{{ title }}</h2>
      <p>Coming soon.</p>
    </section>
  `,
})
export class ComingSoon {
  protected readonly title = inject(ActivatedRoute).snapshot.title;
}
