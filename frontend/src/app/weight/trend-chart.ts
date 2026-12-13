import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { addDays, formatLocalDate } from '../dates';
import { DisplayUnits, formatWeight } from '../units';
import { Dot, trendChartGeometry } from './trend-chart-geometry';
import { TrendPoint, WeighIn } from './weigh-ins';

/** Room around the plot, in px: y labels on the left and date labels below on the full chart. */
const FRAME = {
  full: { height: 184, top: 8, right: 8, bottom: 24, left: 40 },
  mini: { height: 56, top: 6, right: 6, bottom: 6, left: 6 },
} as const;

/**
 * The weight trend chart (user stories 27, 40): weigh-ins as faint dots, the trend as the line, in the
 * user's units. The full size, on Progress, has gridlines, dates and a readout that follows the
 * pointer; the mini size, on Home, is the line and dots alone. Weight carries no meaning color
 * (DESIGN.md, the Meaning-Only Rule), so it is drawn in ink.
 */
@Component({
  selector: 'app-trend-chart',
  styleUrl: './trend-chart.css',
  host: { '[class]': 'size()' },
  template: `
    <svg
      role="img"
      [attr.aria-label]="label()"
      [attr.width]="width()"
      [attr.height]="frame().height"
      (pointermove)="hover($event)"
      (pointerleave)="hovered.set(undefined)"
    >
      <g [attr.transform]="'translate(' + frame().left + ',' + frame().top + ')'">
        @if (size() === 'full') {
          @for (tick of geometry().yTicks; track tick.label) {
            <line
              class="grid"
              x1="0"
              [attr.x2]="plotWidth()"
              [attr.y1]="tick.y"
              [attr.y2]="tick.y"
            />
            <text
              class="tick numeric"
              x="-6"
              [attr.y]="tick.y"
              text-anchor="end"
              dominant-baseline="middle"
            >
              {{ tick.label }}
            </text>
          }
          <text class="tick" x="0" [attr.y]="plotHeight() + 18">{{ startLabel() }}</text>
          <text class="tick" [attr.x]="plotWidth()" [attr.y]="plotHeight() + 18" text-anchor="end">
            today
          </text>
        }
        @if (hovered(); as dot) {
          <line
            class="crosshair"
            [attr.x1]="dot.x"
            [attr.x2]="dot.x"
            y1="0"
            [attr.y2]="plotHeight()"
          />
        }
        @for (dot of geometry().dots; track dot.weighIn.localDate) {
          <circle class="weigh-in" [attr.cx]="dot.x" [attr.cy]="dot.y" r="4" />
        }
        @if (linePoints(); as points) {
          <polyline class="trend" [attr.points]="points" />
        }
        @if (lineEnd(); as end) {
          <circle class="trend-end" [attr.cx]="end.x" [attr.cy]="end.y" r="4" />
        }
      </g>
    </svg>
    @if (readout(); as readout) {
      <p
        class="readout"
        [style.left.px]="readout.left"
        [style.right.px]="readout.right"
        aria-hidden="true"
      >
        <span>{{ readout.date }}</span>
        <span class="numeric">{{ readout.weight }}</span>
        @if (readout.trend) {
          <span class="numeric muted">trend {{ readout.trend }}</span>
        }
      </p>
    }
  `,
})
export class TrendChart {
  readonly weighIns = input.required<WeighIn[]>();
  readonly trend = input.required<TrendPoint[]>();
  readonly today = input.required<string>();
  /** How many days, up to today, the chart shows. */
  readonly days = input.required<number>();
  readonly units = input.required<DisplayUnits>();
  readonly size = input<'full' | 'mini'>('full');
  /** What the chart says to a screen reader, such as "Trend 80.1 kg, down 0.4 kg this week". */
  readonly label = input.required<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The chart is as wide as its container; measured, so text and dots keep their size. */
  protected readonly width = signal(320);
  protected readonly frame = computed(() => FRAME[this.size()]);
  protected readonly plotWidth = computed(
    () => this.width() - this.frame().left - this.frame().right,
  );
  protected readonly plotHeight = computed(
    () => this.frame().height - this.frame().top - this.frame().bottom,
  );

  protected readonly geometry = computed(() =>
    trendChartGeometry({
      weighIns: this.weighIns(),
      trend: this.trend(),
      today: this.today(),
      days: this.days(),
      units: this.units(),
      width: this.plotWidth(),
      height: this.plotHeight(),
    }),
  );
  protected readonly linePoints = computed(
    () =>
      this.geometry()
        .line.map(({ x, y }) => `${x},${y}`)
        .join(' ') || null,
  );
  protected readonly lineEnd = computed(() => this.geometry().line.at(-1));
  protected readonly startLabel = computed(() =>
    formatLocalDate(addDays(this.today(), -(this.days() - 1)), this.today()),
  );

  /** The weigh-in nearest the pointer, on the full chart. */
  protected readonly hovered = signal<Dot | undefined>(undefined);
  protected readonly readout = computed(() => {
    const dot = this.hovered();
    if (!dot) return null;
    const { weighIn } = dot;
    const trend = this.trend().find((point) => point.localDate === weighIn.localDate);
    const x = dot.x + this.frame().left;
    // Beside the crosshair, on whichever side has more room, so it never runs off the chart.
    const onLeftHalf = x < this.width() / 2;
    return {
      left: onLeftHalf ? x + 8 : null,
      right: onLeftHalf ? null : this.width() - x + 8,
      date: formatLocalDate(weighIn.localDate, this.today()),
      weight: formatWeight(weighIn.weightKg, this.units()),
      trend: trend ? formatWeight(trend.trendKg, this.units()) : null,
    };
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Absent in some test environments; the default width stands in.
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) =>
        this.width.set(Math.max(Math.round(entry.contentRect.width), 120)),
      );
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Snaps the readout to the weigh-in nearest the pointer, so nobody has to aim at a dot. */
  protected hover(event: PointerEvent): void {
    const dots = this.geometry().dots;
    if (this.size() !== 'full' || dots.length === 0) return;
    const svg = event.currentTarget as SVGElement;
    const x = event.clientX - svg.getBoundingClientRect().left - this.frame().left;
    const nearest = dots.reduce((best, dot) =>
      Math.abs(dot.x - x) < Math.abs(best.x - x) ? dot : best,
    );
    this.hovered.set(nearest);
  }
}
