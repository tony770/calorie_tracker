package com.calorietracker.weight;

import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * What a valid weigh-in field is (ADR-0015), shared by weigh-ins and onboarding's first weigh-in.
 * Public because onboarding lives in another package. The bounds only keep out typos and values the
 * column can't hold.
 */
public final class WeighInRules {

    private static final BigDecimal MAX_KG = new BigDecimal("1000");

    private WeighInRules() {}

    public static void weightKg(BigDecimal kg) {
        require(kg != null && kg.signum() > 0 && kg.compareTo(MAX_KG) < 0, "weightKg must be between 0 and 1000");
    }

    static void require(boolean valid, String message) {
        if (!valid) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
    }
}
