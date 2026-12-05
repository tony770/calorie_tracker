package com.calorietracker.profile;

import java.math.BigDecimal;
import java.time.ZoneId;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * What a valid profile field is, shared by onboarding and profile edits. Anything else is a 400: the
 * bounds only keep out typos and values the columns can't hold, not unusual but real bodies or goals.
 */
final class ProfileRules {

    static final Set<String> DISPLAY_UNITS = Set.of("metric", "imperial");

    private ProfileRules() {}

    static void displayUnits(String units) {
        require(units != null && DISPLAY_UNITS.contains(units), "displayUnits must be metric or imperial");
    }

    /** An IANA zone name such as America/New_York, as browsers report it; not a fixed offset. */
    static void timeZone(String zone) {
        require(zone != null && ZoneId.getAvailableZoneIds().contains(zone), "timeZone must be an IANA time zone");
    }

    static void heightCm(BigDecimal cm) {
        require(cm != null && cm.signum() > 0 && cm.compareTo(new BigDecimal("300")) < 0, "heightCm must be between 0 and 300");
    }

    static void calorieGoal(Integer kcal) {
        require(kcal != null && kcal > 0 && kcal <= 20_000, "calorieGoal must be between 1 and 20000");
    }

    /** Optional: null means no protein target. */
    static void proteinTargetG(Integer grams) {
        require(grams == null || (grams > 0 && grams <= 1_000), "proteinTargetG must be between 1 and 1000");
    }

    static void require(boolean valid, String message) {
        if (!valid) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
    }
}
