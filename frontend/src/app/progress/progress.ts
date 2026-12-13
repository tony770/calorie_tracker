import { httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { formatLocalDate } from '../dates';
import { Device } from '../device';
import { Button } from '../ui/button';
import { DisplayUnits, formatWeight, formatWeightChange } from '../units';
import { TrendChart } from '../weight/trend-chart';
import { WeighInSheet } from '../weight/weigh-in-sheet';
import { WeighIn, WeighIns, isSaved } from '../weight/weigh-ins';

/** The chart's window: about three months, enough to see a direction (user story 40). */
const CHART_DAYS = 90;

/**
 * The Progress tab (user stories 40–42): the trend weight and its 7- and 30-day change, the chart of
 * weigh-ins and trend, and every weigh-in, each one editable and deletable. A delete happens at once
 * and offers undo instead of asking (ADR-0016); the trend follows once the server has the change.
 */
@Component({
  selector: 'app-progress',
  imports: [Button, TrendChart, WeighInSheet],
  templateUrl: './progress.html',
  styleUrl: './progress.css',
})
export class Progress {
  protected readonly today = inject(Device).today();
  protected readonly weighIns = inject(WeighIns);
  protected readonly chartDays = CHART_DAYS;
  protected readonly isSaved = isSaved;

  /** For the user's display units (ADR-0009). */
  private readonly profile = httpResource<{ displayUnits: DisplayUnits }>(() => '/api/profile');
  protected readonly units = computed(() =>
    this.profile.hasValue() ? this.profile.value().displayUnits : undefined,
  );

  protected readonly summary = computed(() => {
    const trend = this.weighIns.trend();
    const units = this.units();
    const latest = trend?.points.at(-1);
    if (!trend || !units || !latest) return null;
    const change = (kg: number | null) => (kg === null ? '—' : formatWeightChange(kg, units));
    return {
      weight: formatWeight(latest.trendKg, units),
      change7: change(trend.change7Kg),
      change30: change(trend.change30Kg),
    };
  });

  /** What the chart says to a screen reader. */
  protected readonly chartLabel = computed(() => {
    const summary = this.summary();
    if (!summary) return 'Weight trend: no weigh-ins yet';
    return `Weight trend over the last ${CHART_DAYS} days: now ${summary.weight}, ${summary.change7} over 7 days`;
  });

  /** The weigh-in whose row is open for editing, by local date (its id may still be changing). */
  protected readonly editingDate = signal<string | undefined>(undefined);

  constructor() {
    this.weighIns.load();
  }

  protected date(weighIn: WeighIn): string {
    return formatLocalDate(weighIn.localDate, this.today);
  }

  protected weight(weighIn: WeighIn, units: DisplayUnits): string {
    return formatWeight(weighIn.weightKg, units);
  }

  protected delete(weighIn: WeighIn): void {
    if (this.editingDate() === weighIn.localDate) this.editingDate.set(undefined);
    void this.weighIns.delete(weighIn);
  }
}
