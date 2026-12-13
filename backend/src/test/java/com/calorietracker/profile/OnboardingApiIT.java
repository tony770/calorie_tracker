package com.calorietracker.profile;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.test.context.ActiveProfiles;

/** Seam 1: a first-time user completes onboarding and lands in the app (user stories 4–7, 10). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class OnboardingApiIT {

    @LocalServerPort
    int port;

    /** A valid onboarding form as the client sends it: already in metric, with the device's date and zone. */
    static Map<String, Object> onboarding() {
        Map<String, Object> form = new HashMap<>();
        form.put("displayUnits", "imperial");
        form.put("weightKg", 102.058);
        form.put("heightCm", 180.3);
        form.put("calorieGoal", 2400);
        form.put("proteinTargetG", 180);
        form.put("timeZone", "America/New_York");
        form.put("localDate", "2026-12-04");
        form.put("loggedAt", "2026-12-05T03:30:00Z");
        return form;
    }

    @Test
    void aNewUserHasNotOnboarded() {
        ApiClient alice = ApiClient.signedIn(port, "Alice");

        assertThat(json(alice.get("/api/me")).get("onboarded").asBoolean()).isFalse();
    }

    @Test
    void completingOnboardingLandsTheUserInTheApp() {
        ApiClient alice = ApiClient.signedIn(port, "Alice");

        assertThat(alice.post("/api/onboarding", onboarding()).getStatusCode()).isEqualTo(HttpStatus.CREATED);

        assertThat(json(alice.get("/api/me")).get("onboarded").asBoolean()).isTrue();
    }

    @Test
    void theProfileShowsWhatTheUserEntered() {
        ApiClient alice = ApiClient.signedIn(port, "Alice");
        alice.post("/api/onboarding", onboarding());

        JsonNode profile = json(alice.get("/api/profile"));

        assertThat(profile.get("displayUnits").asText()).isEqualTo("imperial");
        assertThat(profile.get("heightCm").decimalValue()).isEqualByComparingTo("180.3");
        assertThat(profile.get("timeZone").asText()).isEqualTo("America/New_York");
        assertThat(profile.get("calorieGoal").asInt()).isEqualTo(2400);
        assertThat(profile.get("proteinTargetG").asInt()).isEqualTo(180);
    }

    @Test
    void theOnboardingWeightIsTheFirstWeighInOnTheDevicesLocalDate() {
        ApiClient alice = ApiClient.signedIn(port, "Alice");
        // 22:30 in New York on the 4th is already the 5th in UTC: the client's date wins (ADR-0008).
        alice.post("/api/onboarding", onboarding());

        JsonNode weighIns = json(alice.get("/api/weigh-ins"));

        assertThat(weighIns).hasSize(1);
        assertThat(weighIns.get(0).get("localDate").asText()).isEqualTo("2026-12-04");
        assertThat(weighIns.get(0).get("weightKg").decimalValue()).isEqualByComparingTo("102.058");
    }

    @Test
    void onboardingTwiceIsAConflictAndChangesNothing() {
        ApiClient alice = ApiClient.signedIn(port, "Alice");
        alice.post("/api/onboarding", onboarding());

        Map<String, Object> again = onboarding();
        again.put("displayUnits", "metric");
        again.put("localDate", "2026-12-05");

        assertThat(alice.post("/api/onboarding", again).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(json(alice.get("/api/profile")).get("displayUnits").asText()).isEqualTo("imperial");
        assertThat(json(alice.get("/api/weigh-ins"))).hasSize(1);
    }

    // Repeated: a race shows up only on some runs, so one run proves little (ticket 27).
    @RepeatedTest(20)
    void submittingOnboardingTwiceAtOnceOnboardsOnceAndConflictsTheRest() throws Exception {
        ApiClient alice = ApiClient.signedIn(port, "Alice");
        // A double tap, or two tabs: the same session submits several times at the same moment.
        List<ApiClient> tabs = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            ApiClient tab = ApiClient.anonymous(port);
            alice.copySessionTo(tab);
            tab.get("/api/status");
            tabs.add(tab);
        }
        CyclicBarrier together = new CyclicBarrier(tabs.size());
        List<HttpStatusCode> statuses;
        try (ExecutorService pool = Executors.newFixedThreadPool(tabs.size())) {
            List<Future<HttpStatusCode>> submits = new ArrayList<>();
            for (ApiClient tab : tabs) {
                submits.add(pool.submit(() -> {
                    together.await();
                    return tab.post("/api/onboarding", onboarding()).getStatusCode();
                }));
            }
            statuses = new ArrayList<>();
            for (Future<HttpStatusCode> submit : submits) {
                statuses.add(submit.get());
            }
        }

        assertThat(statuses).containsOnlyOnce(HttpStatus.CREATED);
        assertThat(statuses).filteredOn(status -> status != HttpStatus.CREATED).containsOnly(HttpStatus.CONFLICT);
        assertThat(json(alice.get("/api/weigh-ins"))).hasSize(1);
    }

    @ParameterizedTest(name = "{0} = {1}")
    @CsvSource(nullValues = "null", value = {
        "displayUnits, furlongs",
        "displayUnits, null",
        "timeZone, Mars/Olympus_Mons",
        "timeZone, +05:00",
        "timeZone, null",
        "weightKg, 0",
        "weightKg, null",
        "heightCm, -170",
        "heightCm, null",
        "calorieGoal, 0",
        "calorieGoal, null",
        "proteinTargetG, 0",
        "localDate, null",
        "loggedAt, null",
    })
    void anInvalidFormIsRejectedAndSavesNothing(String field, String value) {
        ApiClient alice = ApiClient.signedIn(port, "Alice");
        Map<String, Object> form = onboarding();
        form.put(field, value);

        assertThat(alice.post("/api/onboarding", form).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(json(alice.get("/api/me")).get("onboarded").asBoolean()).isFalse();
    }
}
