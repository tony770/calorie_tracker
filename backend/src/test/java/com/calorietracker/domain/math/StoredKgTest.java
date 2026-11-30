package com.calorietracker.domain.math;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

/** Seam 2: pure domain math, no Spring context. */
class StoredKgTest {

    @Test
    void roundsToThreeDecimalPlacesHalfUp() {
        assertThat(StoredKg.of(new BigDecimal("102.0582"))).isEqualByComparingTo("102.058");
        assertThat(StoredKg.of(new BigDecimal("102.0585"))).isEqualByComparingTo("102.059");
    }

    @Test
    void keepsWholeKilogramsExact() {
        assertThat(StoredKg.of(new BigDecimal("80"))).isEqualByComparingTo("80.000");
    }
}
