package com.calorietracker.weight;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

/**
 * Seam 1: weigh-ins, one per user per local date (ADR-0008). A second save on the same local date
 * replaces the first and says what it replaced (user story 39); past local dates can be logged (story 43).
 * Cross-user isolation by id is {@link WeighInIsolationIT}.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class WeighInApiIT {

    /** The onboarding date, so the onboarding weight is that day's weigh-in. */
    static final String ONBOARDING_DATE = "2026-12-04";

    @LocalServerPort
    int port;

    /** Onboards a new user, whose onboarding weight becomes their first weigh-in. */
    ApiClient onboardedUser(String name, double weightKg) {
        return onboardedUser(port, name, weightKg);
    }

    /** Onboards a new user on {@link #ONBOARDING_DATE}, whose onboarding weight becomes their first weigh-in. */
    static ApiClient onboardedUser(int port, String name, double weightKg) {
        ApiClient user = ApiClient.signedIn(port, name);
        user.post("/api/onboarding", Map.of(
                "displayUnits", "metric",
                "weightKg", weightKg,
                "heightCm", 175.0,
                "calorieGoal", 2200,
                "timeZone", "Europe/Berlin",
                "localDate", ONBOARDING_DATE,
                "loggedAt", "2026-12-04T08:00:00Z"));
        return user;
    }

    static Map<String, Object> weighIn(String localDate, Object weightKg) {
        Map<String, Object> body = new HashMap<>();
        body.put("localDate", localDate);
        body.put("loggedAt", "2026-12-05T07:30:00Z");
        body.put("weightKg", weightKg);
        return body;
    }

    @Test
    void eachUserListsOnlyTheirOwnWeighIns() {
        ApiClient alice = onboardedUser("Alice", 70.5);
        ApiClient bob = onboardedUser("Bob", 90.25);

        assertThat(json(alice.get("/api/weigh-ins")).findValuesAsText("weightKg")).containsExactly("70.5");
        assertThat(json(bob.get("/api/weigh-ins")).findValuesAsText("weightKg")).containsExactly("90.25");
    }

    @Test
    void aUserWhoHasNotOnboardedHasNoWeighIns() {
        onboardedUser("Alice", 70.5);
        ApiClient carol = ApiClient.signedIn(port, "Carol");

        assertThat(json(carol.get("/api/weigh-ins"))).isEmpty();
    }

    @Test
    void aWeighInOnANewLocalDateIsAddedAndReplacesNothing() {
        ApiClient alice = onboardedUser("Alice", 80.0);

        ResponseEntity<String> saved = alice.post("/api/weigh-ins", weighIn("2026-12-05", 79.6));

        assertThat(saved.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode body = json(saved);
        assertThat(body.get("localDate").asText()).isEqualTo("2026-12-05");
        assertThat(body.get("weightKg").decimalValue()).isEqualByComparingTo("79.6");
        assertThat(body.get("replacedWeightKg").isNull()).isTrue();
        assertThat(json(alice.get("/api/weigh-ins")).findValuesAsText("localDate"))
                .containsExactly("2026-12-05", ONBOARDING_DATE);
    }

    @Test
    void aSecondWeighInOnTheSameLocalDateReplacesTheFirstAndSaysWhatItReplaced() {
        ApiClient alice = onboardedUser("Alice", 80.0);
        long firstId = json(alice.post("/api/weigh-ins", weighIn("2026-12-05", 79.6))).get("id").asLong();

        JsonNode second = json(alice.post("/api/weigh-ins", weighIn("2026-12-05", 79.2)));

        assertThat(second.get("id").asLong()).isEqualTo(firstId);
        assertThat(second.get("weightKg").decimalValue()).isEqualByComparingTo("79.2");
        assertThat(second.get("replacedWeightKg").decimalValue()).isEqualByComparingTo("79.6");
        JsonNode list = json(alice.get("/api/weigh-ins"));
        assertThat(list.findValuesAsText("localDate")).containsExactly("2026-12-05", ONBOARDING_DATE);
        assertThat(list.get(0).get("weightKg").decimalValue()).isEqualByComparingTo("79.2");
    }

    @Test
    void aWeighInCanBeLoggedForAPastLocalDate() {
        ApiClient alice = onboardedUser("Alice", 80.0);

        ResponseEntity<String> saved = alice.post("/api/weigh-ins", weighIn("2026-11-20", 81.4));

        assertThat(saved.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(json(alice.get("/api/weigh-ins")).findValuesAsText("localDate"))
                .containsExactly(ONBOARDING_DATE, "2026-11-20");
    }

    @Test
    void replacingTheOnboardingWeighInWorksLikeAnyOther() {
        ApiClient alice = onboardedUser("Alice", 80.0);

        JsonNode saved = json(alice.post("/api/weigh-ins", weighIn(ONBOARDING_DATE, 80.4)));

        assertThat(saved.get("replacedWeightKg").decimalValue()).isEqualByComparingTo("80.0");
        assertThat(json(alice.get("/api/weigh-ins")).findValuesAsText("weightKg")).containsExactly("80.4");
    }

    @Test
    void anInvalidWeighInIsRejectedAndChangesNothing() {
        ApiClient alice = onboardedUser("Alice", 80.0);
        Map<String, Object> missingDate = weighIn(null, 79.0);
        Map<String, Object> missingLoggedAt = weighIn("2026-12-05", 79.0);
        missingLoggedAt.remove("loggedAt");

        for (Map<String, Object> invalid : List.of(
            weighIn("2026-12-05", null),
            weighIn("2026-12-05", 0),
            weighIn("2026-12-05", -70),
            weighIn("2026-12-05", 1000),
            missingDate,
            missingLoggedAt)) {
            assertThat(alice.post("/api/weigh-ins", invalid).getStatusCode())
                    .as("%s", invalid)
                    .isEqualTo(HttpStatus.BAD_REQUEST);
        }
        assertThat(json(alice.get("/api/weigh-ins")).findValuesAsText("weightKg")).containsExactly("80.0");
    }

    @Test
    void theOwnerCanChangeAWeighInsWeight() {
        ApiClient alice = onboardedUser("Alice", 80.0);
        long id = json(alice.post("/api/weigh-ins", weighIn("2026-12-05", 79.2))).get("id").asLong();

        ResponseEntity<String> updated = alice.put("/api/weigh-ins/" + id, Map.of("weightKg", 79.6));

        assertThat(updated.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode read = json(alice.get("/api/weigh-ins/" + id));
        assertThat(read.get("localDate").asText()).isEqualTo("2026-12-05");
        assertThat(read.get("weightKg").decimalValue()).isEqualByComparingTo("79.6");
    }

    @Test
    void anInvalidWeightIsRejectedOnUpdateAndChangesNothing() {
        ApiClient alice = onboardedUser("Alice", 80.0);
        long id = json(alice.post("/api/weigh-ins", weighIn("2026-12-05", 79.2))).get("id").asLong();

        Map<String, Object> missingWeight = new HashMap<>();
        missingWeight.put("weightKg", null);

        for (Map<String, Object> invalid :
                List.<Map<String, Object>>of(missingWeight, Map.of("weightKg", 0), Map.of("weightKg", -70), Map.of("weightKg", 1000))) {
            assertThat(alice.put("/api/weigh-ins/" + id, invalid).getStatusCode())
                    .as("%s", invalid)
                    .isEqualTo(HttpStatus.BAD_REQUEST);
        }
        assertThat(json(alice.get("/api/weigh-ins/" + id)).get("weightKg").decimalValue())
                .isEqualByComparingTo("79.2");
    }

    @Test
    void theOwnerCanDeleteAWeighIn() {
        ApiClient alice = onboardedUser("Alice", 80.0);
        long id = json(alice.post("/api/weigh-ins", weighIn("2026-12-05", 79.2))).get("id").asLong();

        assertThat(alice.delete("/api/weigh-ins/" + id).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);

        assertThat(alice.get("/api/weigh-ins/" + id).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(json(alice.get("/api/weigh-ins")).findValuesAsText("localDate")).containsExactly(ONBOARDING_DATE);
    }

    @Test
    void signedOutVisitorsCannotWeighIn() {
        ApiClient visitor = ApiClient.anonymous(port);

        assertThat(visitor.post("/api/weigh-ins", weighIn("2026-12-05", 79.0)).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
    }
}
