import { HttpErrorResponse, httpResource } from '@angular/common/http';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatLocalDate } from '../dates';
import { Device } from '../device';
import { formatKcal } from '../motion/kcal-format';
import { ProgressRing } from '../motion/progress-ring';
import { Button } from '../ui/button';
import { DisplayUnits, formatWeight, formatWeightChange } from '../units';
import { TrendChart } from '../weight/trend-chart';
import { WeighInSheet } from '../weight/weigh-in-sheet';
import { WeighIns } from '../weight/weigh-ins';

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
 * The Home tab: today's remaining in the ring, where it comes from, the latest weigh-in with the
 * mini trend chart, and the
 * three one-tap logs (user stories 19–21, 25). "Weigh in" opens the quick weigh-in in place of the
 * actions (user story 38); the other two lead to placeholder tabs until their tickets land.
 */
@Component({
  selector: 'app-home',
  imports: [Button, ProgressRing, RouterLink, TrendChart, WeighInSheet],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly today = inject(Device).today();
  /** The mini chart's window: about a month (user story 27). */
  protected readonly miniChartDays = 30;
  private readonly injector = inject(Injector);
  protected readonly weighIns = inject(WeighIns);

  /** Requested afresh each time Home opens, so it reflects what was logged on other tabs. */
  protected readonly dashboard = httpResource<Dashboard>(
    () => `/api/dashboard?localDate=${this.today}`,
  );

  /**
   * 404: no calorie goal yet on the device's today. It happens when the device's day falls before
   * the day the user onboarded (a westward flight, a wrong clock); setting the goal on Profile
   * makes it apply from today.
   */
  protected readonly noGoalYet = computed(() => {
    const error = this.dashboard.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  /** For the user's display units (ADR-0009). */
  private readonly profile = httpResource<{ displayUnits: DisplayUnits }>(() => '/api/profile');
  protected readonly units = computed(() =>
    this.profile.hasValue() ? this.profile.value().displayUnits : undefined,
  );

  protected readonly latestWeight = computed(() => {
    const latest = this.weighIns.latest();
    const units = this.units();
    if (!latest || !units) return null;
    return {
      weight: formatWeight(latest.weightKg, units),
      date: formatLocalDate(latest.localDate, this.today),
      units,
    };
  });

  /** The trend in words, such as "Trend 80.4 kg · −0.3 kg this week"; also the chart's label. */
  protected readonly trendCaption = computed(() => {
    const trend = this.weighIns.trend();
    const units = this.units();
    const latest = trend?.points.at(-1);
    if (!trend || !units || !latest) return null;
    const weight = `Trend ${formatWeight(latest.trendKg, units)}`;
    return trend.change7Kg === null
      ? weight
      : `${weight} · ${formatWeightChange(trend.change7Kg, units)} this week`;
  });

  protected readonly weighingIn = signal(false);
  private readonly weighInButton = viewChild('weighInButton', { read: ElementRef<HTMLElement> });

  constructor() {
    this.weighIns.load();
  }

  /** The sheet replaced the actions; give focus back to the button that opened it. */
  protected closeWeighIn(): void {
    this.weighingIn.set(false);
    afterNextRender(() => this.weighInButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected readonly formatKcal = formatKcal;
}
