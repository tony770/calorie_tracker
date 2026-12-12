import { DisplayUnits, fromStoredKg } from '../units';
import { TrendPoint, WeighIn } from './weigh-ins';

export interface TrendChartInput {
  /** Drawn as dots: the store's, so an edit or delete moves them at once. */
  weighIns: WeighIn[];
  /** Drawn as the line, oldest first: the server's, which follows once a change has saved. */
  trend: TrendPoint[];
  /** The window is the `days` days that end on `today` (local dates, ADR-0008). */
  today: string;
  days: number;
  units: DisplayUnits;
  /** The plot area, in SVG user units. */
  width: number;
  height: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface Dot extends Position {
  weighIn: WeighIn;
}

export interface YTick {
  y: number;
  /** The weight in the user's units, such as "80" or "176". */
  label: string;
}

export interface TrendChartGeometry {
  dots: Dot[];
  /** The trend line's points, left to right. */
  line: Position[];
  /** Gridlines, bottom to top; none when there is nothing to draw. */
  yTicks: YTick[];
}

/** The smallest span the y axis shows, so a steady week doesn't look like a cliff. */
const MIN_SPAN: Record<DisplayUnits, number> = { metric: 2, imperial: 4 };
/** Gridline steps to choose from, in the user's units; the first that needs at most 4 gaps wins. */
const STEPS = [0.5, 1, 2, 5, 10, 20, 50];
const MAX_GAPS = 4;

/** Where the weight trend chart draws its marks (user story 40). */
export function trendChartGeometry(input: TrendChartInput): TrendChartGeometry {
  const { today, days, units, width, height } = input;
  const start = addDays(today, -(days - 1));
  const inWindow = (localDate: string) => localDate >= start && localDate <= today;

  const weighIns = input.weighIns.filter((weighIn) => inWindow(weighIn.localDate));
  const trend: { localDate: string; trendKg: number }[] = input.trend.filter((point) =>
    inWindow(point.localDate),
  );
  const edge = trendAt(start, input.trend);
  if (edge !== undefined && trend[0]?.localDate !== start)
    trend.unshift({ localDate: start, trendKg: edge });
  const values = [
    ...weighIns.map((weighIn) => fromStoredKg(weighIn.weightKg, units)),
    ...trend.map((point) => fromStoredKg(point.trendKg, units)),
  ];
  if (values.length === 0) return { dots: [], line: [], yTicks: [] };

  const { low, high, step } = yAxis(Math.min(...values), Math.max(...values), MIN_SPAN[units]);
  const x = (localDate: string) => (daysBetween(start, localDate) * width) / (days - 1);
  const y = (kg: number) => height - ((fromStoredKg(kg, units) - low) * height) / (high - low);

  const yTicks: YTick[] = [];
  for (let value = low; value <= high + step / 2; value += step) {
    yTicks.push({ y: height - ((value - low) * height) / (high - low), label: `${round(value)}` });
  }

  return {
    dots: weighIns.map((weighIn) => ({
      x: x(weighIn.localDate),
      y: y(weighIn.weightKg),
      weighIn,
    })),
    line: trend.map((point) => ({ x: x(point.localDate), y: y(point.trendKg) })),
    yTicks,
  };
}

/**
 * The trend line's height on a date between two of its points, so a line that began before the
 * window enters at its left edge rather than at the first weigh-in inside it. Undefined unless the
 * date falls between two points.
 */
function trendAt(localDate: string, trend: TrendPoint[]): number | undefined {
  const after = trend.findIndex((point) => point.localDate > localDate);
  if (after <= 0) return undefined;
  const [left, right] = [trend[after - 1], trend[after]];
  const share =
    daysBetween(left.localDate, localDate) / daysBetween(left.localDate, right.localDate);
  return left.trendKg + (right.trendKg - left.trendKg) * share;
}

/** Widens the values to at least `minSpan`, then snaps both ends out to a gridline step. */
function yAxis(min: number, max: number, minSpan: number) {
  const middle = (min + max) / 2;
  const span = Math.max(max - min, minSpan);
  const [bottom, top] = [middle - span / 2, middle + span / 2];
  for (const step of STEPS) {
    const low = Math.floor(bottom / step) * step;
    const high = Math.ceil(top / step) * step;
    if ((high - low) / step <= MAX_GAPS) return { low, high, step };
  }
  const step = STEPS[STEPS.length - 1];
  return { low: Math.floor(bottom / step) * step, high: Math.ceil(top / step) * step, step };
}

/** Whole days from one local date to another; read at UTC midnight so no zone can shift them. */
function daysBetween(from: string, to: string): number {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
}

function addDays(localDate: string, days: number): string {
  return new Date(Date.parse(`${localDate}T00:00:00Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** Gridline labels: no floating-point tails such as 80.50000000001. */
function round(value: number): number {
  return Math.round(value * 10) / 10;
}
