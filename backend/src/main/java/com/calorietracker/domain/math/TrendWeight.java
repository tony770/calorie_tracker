package com.calorietracker.domain.math;

import java.math.BigDecimal;
import java.math.MathContext;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Trend weight: an exponential moving average of weigh-ins, derived on read (ADR-0006). */
public final class TrendWeight {

    /** A weigh-in: its local date and weight in kg. */
    public record Reading(LocalDate localDate, BigDecimal weightKg) {}

    /** A weigh-in with the trend weight as of its date, rounded to stored kg. */
    public record Point(LocalDate localDate, BigDecimal weightKg, BigDecimal trendKg) {}

    /** How far each day's weigh-in pulls the trend toward itself. */
    static final BigDecimal ALPHA = new BigDecimal("0.1");

    /** Full precision while averaging; only the results are rounded to stored kg. */
    private static final MathContext MATH = MathContext.DECIMAL64;

    private TrendWeight() {}

    /** Each weigh-in with its trend; {@code readings} and the result are oldest first. */
    public static List<Point> of(List<Reading> readings) {
        var points = new ArrayList<Point>();
        BigDecimal trend = null;
        LocalDate previous = null;
        for (var reading : readings) {
            if (trend == null) {
                trend = reading.weightKg();
            } else {
                long days = ChronoUnit.DAYS.between(previous, reading.localDate());
                trend = trend.add(pullAfter(days).multiply(reading.weightKg().subtract(trend)), MATH);
            }
            previous = reading.localDate();
            points.add(new Point(reading.localDate(), reading.weightKg(), StoredKg.of(trend)));
        }
        return points;
    }

    /**
     * How far the trend moved over the {@code days} days up to {@code asOf}: the trend on {@code asOf}
     * minus the trend {@code days} earlier, where the trend on a date is that of the latest weigh-in on
     * or before it. Empty if there is no weigh-in that far back.
     */
    public static Optional<BigDecimal> change(List<Point> points, LocalDate asOf, int days) {
        var now = trendOn(points, asOf);
        var then = trendOn(points, asOf.minusDays(days));
        if (now.isEmpty() || then.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(now.get().subtract(then.get()));
    }

    private static Optional<BigDecimal> trendOn(List<Point> points, LocalDate date) {
        return points.stream()
                .filter(point -> !point.localDate().isAfter(date))
                .reduce((earlier, later) -> later)
                .map(Point::trendKg);
    }

    /**
     * How far a weigh-in pulls the trend after {@code days} days: 1 − (1 − α)^days. A daily weigh-in
     * pulls α; one after a gap pulls as far as daily weigh-ins of that weight over the gap would have.
     */
    private static BigDecimal pullAfter(long days) {
        return BigDecimal.ONE.subtract(BigDecimal.ONE.subtract(ALPHA).pow(Math.toIntExact(days), MATH));
    }
}
