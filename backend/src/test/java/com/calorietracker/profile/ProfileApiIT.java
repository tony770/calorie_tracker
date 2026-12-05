package com.calorietracker.profile;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;

/** Seam 1: the Profile tab edits units, height, time zone, calorie goal, and protein target (stories 8, 10, 11). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class ProfileApiIT {

    @LocalServerPort
    int port;

    /** A user who onboarded on 2026-12-04 (imperial, 180.3 cm, New York, 2400 kcal, 180 g protein). */
    ApiClient onboardedUser() {
        ApiClient user = ApiClient.signedIn(port, "Alice");
        user.post("/api/onboarding", OnboardingApiIT.onboarding());
        return user;
    }

    /** The profile form as the Profile tab sends it, unchanged from onboarding, on the client's today. */
    static Map<String, Object> edit() {
        Map<String, Object> form = new HashMap<>();
        form.put("displayUnits", "imperial");
        form.put("heightCm", 180.3);
        form.put("timeZone", "America/New_York");
        form.put("calorieGoal", 2400);
        form.put("proteinTargetG", 180);
        form.put("localDate", "2026-12-10");
        return form;
    }

    @Test
    void editingUnitsHeightAndTimeZoneIsSaved() {
        ApiClient alice = onboardedUser();
        Map<String, Object> form = edit();
        form.put("displayUnits", "metric");
        form.put("heightCm", 175.0);
        form.put("timeZone", "Europe/Berlin");

        assertThat(alice.put("/api/profile", form).getStatusCode()).isEqualTo(HttpStatus.OK);

        JsonNode profile = json(alice.get("/api/profile"));
        assertThat(profile.get("displayUnits").asText()).isEqualTo("metric");
        assertThat(profile.get("heightCm").decimalValue()).isEqualByComparingTo("175.0");
        assertThat(profile.get("timeZone").asText()).isEqualTo("Europe/Berlin");
    }

    @Test
    void changingTheCalorieGoalShowsTheNewGoal() {
        ApiClient alice = onboardedUser();
        Map<String, Object> form = edit();
        form.put("calorieGoal", 2100);

        alice.put("/api/profile", form);

        assertThat(json(alice.get("/api/profile")).get("calorieGoal").asInt()).isEqualTo(2100);
    }

    @Test
    void theProteinTargetCanBeChangedAndCleared() {
        ApiClient alice = onboardedUser();
        Map<String, Object> form = edit();

        form.put("proteinTargetG", 150);
        alice.put("/api/profile", form);
        assertThat(json(alice.get("/api/profile")).get("proteinTargetG").asInt()).isEqualTo(150);

        form.put("proteinTargetG", null);
        alice.put("/api/profile", form);
        assertThat(json(alice.get("/api/profile")).get("proteinTargetG").isNull()).isTrue();
    }

    @ParameterizedTest(name = "{0} = {1}")
    @CsvSource(nullValues = "null", value = {
        "displayUnits, furlongs",
        "timeZone, EST5EDT_typo",
        "heightCm, 0",
        "calorieGoal, null",
        "proteinTargetG, -5",
        "localDate, null",
    })
    void anInvalidEditIsRejectedAndChangesNothing(String field, String value) {
        ApiClient alice = onboardedUser();
        Map<String, Object> form = edit();
        form.put("displayUnits", "metric");
        form.put(field, value);

        assertThat(alice.put("/api/profile", form).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(json(alice.get("/api/profile")).get("displayUnits").asText()).isEqualTo("imperial");
    }

    @Test
    void thereIsNoProfileToEditBeforeOnboarding() {
        ApiClient bob = ApiClient.signedIn(port, "Bob");

        assertThat(bob.get("/api/profile").getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(bob.put("/api/profile", edit()).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }
}
