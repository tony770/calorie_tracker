package com.calorietracker.exercise;

import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** What a valid exercise field is (ADR-0015). The bounds match the exercises table's checks. */
final class ExerciseRules {

    static final Set<String> TYPES = Set.of("weighted", "bodyweight", "dumbbell");
    static final int MAX_NAME_LENGTH = 80;
    static final int MIN_REST_SECONDS = 15;
    static final int MAX_REST_SECONDS = 900;

    private ExerciseRules() {}

    /**
     * A name as it is stored and compared: no spaces at the ends and single spaces inside, so
     * " Bench   press" is the same exercise as "Bench press" (user story 47). Null stays null.
     */
    static String normalizedName(String name) {
        return name == null ? null : name.strip().replaceAll("\\s+", " ");
    }

    static void name(String name) {
        String normalized = normalizedName(name);
        require(normalized != null && !normalized.isEmpty() && normalized.length() <= MAX_NAME_LENGTH,
                "name must be 1 to " + MAX_NAME_LENGTH + " characters");
    }

    static void type(String type) {
        require(type != null && TYPES.contains(type), "type must be weighted, bodyweight or dumbbell");
    }

    /** Optional: null means the app's default rest. */
    static void defaultRestSeconds(Integer seconds) {
        require(seconds == null || (seconds >= MIN_REST_SECONDS && seconds <= MAX_REST_SECONDS),
                "defaultRestSeconds must be between " + MIN_REST_SECONDS + " and " + MAX_REST_SECONDS);
    }

    static void require(boolean valid, String message) {
        if (!valid) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
    }
}
