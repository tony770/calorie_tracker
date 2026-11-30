package com.calorietracker.domain.math;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Weights are stored in kg as numeric(7,3) (ADR-0009). */
public final class StoredKg {

    private static final int SCALE = 3;

    private StoredKg() {}

    /** Rounds a kg value to the precision it is stored at. */
    public static BigDecimal of(BigDecimal kg) {
        return kg.setScale(SCALE, RoundingMode.HALF_UP);
    }
}
