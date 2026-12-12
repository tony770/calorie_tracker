package com.calorietracker.domain.math;

import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.domain.math.TrendWeight.Point;
import com.calorietracker.domain.math.TrendWeight.Reading;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Seam 2: trend weight (ADR-0006), pure domain math. */
class TrendWeightTest {

    @Test
    void emptyHistoryHasNoTrend() {
        assertThat(TrendWeight.of(List.of())).isEmpty();
    }

    @Test
    void aSingleWeighInIsItsOwnTrend() {
        var points = TrendWeight.of(List.of(reading("2026-12-01", "80.4")));

        assertThat(points).hasSize(1);
        assertThat(points.get(0).localDate()).isEqualTo(LocalDate.parse("2026-12-01"));
        assertThat(points.get(0).weightKg()).isEqualByComparingTo("80.4");
        assertThat(points.get(0).trendKg()).isEqualByComparingTo("80.400");
    }

    @Test
    void dailyWeighInsMoveTheTrendATenthOfTheWayEachDay() {
        var points = TrendWeight.of(List.of(
                reading("2026-12-01", "80"),
                reading("2026-12-02", "81"),
                reading("2026-12-03", "79")));

        // 80 → 80 + 0.1 × (81 − 80) = 80.1 → 80.1 + 0.1 × (79 − 80.1) = 79.99
        assertThat(points).extracting(Point::trendKg)
                .usingElementComparator(BigDecimal::compareTo)
                .containsExactly(new BigDecimal("80"), new BigDecimal("80.1"), new BigDecimal("79.99"));
    }

    @Test
    void aWeighInAfterAGapPullsTheTrendAsFarAsTheMissedDaysWould() {
        var points = TrendWeight.of(List.of(
                reading("2026-12-01", "80"),
                reading("2026-12-11", "90")));

        // Ten days: the pull is 1 − 0.9^10 = 0.6513215599, so 80 + 10 × 0.6513… = 86.513
        assertThat(points.get(1).trendKg()).isEqualByComparingTo("86.513");
    }

    @Test
    void theChangeOverSomeDaysIsTheTrendNowMinusTheTrendThatManyDaysAgo() {
        var points = TrendWeight.of(List.of(
                reading("2026-12-01", "80"),
                reading("2026-12-02", "81"),
                reading("2026-12-03", "79")));

        // Dec 9's trend is Dec 3's (79.99); Dec 2's is 80.1.
        assertThat(TrendWeight.change(points, LocalDate.parse("2026-12-09"), 7))
                .hasValueSatisfying(change -> assertThat(change).isEqualByComparingTo("-0.11"));
    }

    @Test
    void thereIsNoChangeWithoutATrendThatManyDaysAgo() {
        var points = TrendWeight.of(List.of(reading("2026-12-01", "80"), reading("2026-12-03", "79")));

        assertThat(TrendWeight.change(points, LocalDate.parse("2026-12-03"), 7)).isEmpty();
        assertThat(TrendWeight.change(List.of(), LocalDate.parse("2026-12-03"), 7)).isEmpty();
    }

    private static Reading reading(String localDate, String weightKg) {
        return new Reading(LocalDate.parse(localDate), new BigDecimal(weightKg));
    }
}
