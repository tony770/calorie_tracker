import { TrendPoint } from './weigh-ins';
import { trendChartGeometry } from './trend-chart-geometry';

/**
 * Where the weight trend chart draws its marks: weigh-ins as dots, the trend as a line, inside a
 * window of days ending today, in the user's units (ADR-0009). Worked by hand below.
 */
describe('trendChartGeometry', () => {
  /** A 31-day window, Dec 1 to Dec 31, 300 × 100: each day is 10 across. */
  const box = { today: '2026-12-31', days: 31, width: 300, height: 100 };

  const point = (id: number, localDate: string, weightKg: number, trendKg: number): TrendPoint => ({
    id,
    localDate,
    weightKg,
    trendKg,
  });

  it('draws nothing without weigh-ins', () => {
    const geometry = trendChartGeometry({ ...box, units: 'metric', weighIns: [], trend: [] });

    expect(geometry.dots).toEqual([]);
    expect(geometry.line).toEqual([]);
    expect(geometry.yTicks).toEqual([]);
  });

  it('places each weigh-in by its date, and the trend through its points', () => {
    const trend = [point(1, '2026-12-01', 80, 80), point(2, '2026-12-16', 81, 80.5)];

    const geometry = trendChartGeometry({ ...box, units: 'metric', weighIns: trend, trend });

    // 80 to 81 kg, widened to a 2 kg span around 80.5: 79.5–81.5, four 0.5 kg gaps.
    expect(geometry.yTicks.map((tick) => tick.label)).toEqual(['79.5', '80', '80.5', '81', '81.5']);
    // 80 kg is a quarter of the way up; 81 three quarters; 80.5 half. Dec 16 is 15 days in.
    expect(geometry.dots.map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 0, y: 75 },
      { x: 150, y: 25 },
    ]);
    expect(geometry.line).toEqual([
      { x: 0, y: 75 },
      { x: 150, y: 50 },
    ]);
  });

  it('leaves out weigh-ins before the window, but brings the trend in from its left edge', () => {
    const trend = [point(1, '2026-11-21', 82, 82), point(2, '2026-12-11', 80, 80)];

    const geometry = trendChartGeometry({ ...box, units: 'metric', weighIns: trend, trend });

    expect(geometry.dots.map((dot) => dot.weighIn.id)).toEqual([2]);
    // Dec 1 is halfway from Nov 21 to Dec 11, so the line enters at 81 kg. The axis is 79.5–81.5.
    expect(geometry.line).toEqual([
      { x: 0, y: 25 },
      { x: 100, y: 75 },
    ]);
  });

  it("reads the axis in the user's units", () => {
    // 80 kg is 176.4 lb; a 4 lb span around it, 174.4–178.4, snaps to 2 lb gridlines.
    const trend = [point(1, '2026-12-31', 80, 80)];

    const geometry = trendChartGeometry({ ...box, units: 'imperial', weighIns: trend, trend });

    expect(geometry.yTicks.map((tick) => tick.label)).toEqual(['174', '176', '178', '180']);
    // 176.4 is 2.4 lb up a 6 lb axis.
    expect(geometry.dots[0].y).toBeCloseTo(60);
    expect(geometry.dots[0].x).toBe(300);
  });
});
