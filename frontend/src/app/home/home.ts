import { httpResource } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Device } from '../device';
import { formatKcal } from '../motion/kcal-format';
import { ProgressRing } from '../motion/progress-ring';
import { Button } from '../ui/button';

/** GET /api/dashboard for one local date (spec: Dashboard read model). */
interface Dashboard {
  localDate: string;
  calorieGoal: number;
  eaten: number;
  burned: number;
  /** goal − eaten + burned (ADR-0005). */
  remaining: number;
  proteinG: number;
  proteinTargetG: number | null;
}

/**
 * The Home tab: today's remaining in the ring, where it comes from, and the three one-tap logs
 * (user stories 19–21, 25). The actions lead to placeholder tabs until their tickets land.
 */
@Component({
  selector: 'app-home',
  imports: [Button, ProgressRing, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly today = inject(Device).today();

  /** Requested afresh each time Home opens, so it reflects what was logged on other tabs. */
  protected readonly dashboard = httpResource<Dashboard>(
    () => `/api/dashboard?localDate=${this.today}`,
  );

  protected readonly kcal = formatKcal;
}
