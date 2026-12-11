package com.calorietracker.dashboard;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;

/**
 * Seam 1: the home dashboard for a local date (user stories 19–21). Nothing can be eaten or burned
 * yet, so the totals are zero; tickets 13, 17 and 18 add those sources.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class DashboardApiIT {

    @LocalServerPort
    int port;

    /** Alice, onboarded on 2026-12-04 with a 2400 kcal goal and a 180 g protein target. */
    ApiClient onboardedUser() {
        return onboardedUser("Alice", 2400);
    }

    /** Onboarded on 2026-12-04 with this calorie goal and a 180 g protein target. */
    ApiClient onboardedUser(String name, int calorieGoal) {
        ApiClient user = ApiClient.signedIn(port, name);
        Map<String, Object> form = new HashMap<>();
        form.put("displayUnits", "metric");
        form.put("weightKg", 80);
        form.put("heightCm", 180);
        form.put("calorieGoal", calorieGoal);
        form.put("proteinTargetG", 180);
        form.put("timeZone", "America/New_York");
        form.put("localDate", "2026-12-04");
        form.put("loggedAt", "2026-12-04T14:00:00Z");
        assertThat(user.post("/api/onboarding", form).getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return user;
    }

    /** Edits the profile on this local date; a null protein target clears it. */
    void editProfile(ApiClient user, String today, int calorieGoal, Integer proteinTargetG) {
        Map<String, Object> form = new HashMap<>();
        form.put("displayUnits", "metric");
        form.put("heightCm", 180);
        form.put("timeZone", "America/New_York");
        form.put("calorieGoal", calorieGoal);
        form.put("proteinTargetG", proteinTargetG);
        form.put("localDate", today);
        assertThat(user.put("/api/profile", form).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    JsonNode dashboard(ApiClient user, String localDate) {
        var response = user.get("/api/dashboard?localDate=" + localDate);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        return json(response);
    }

    @Test
    void withNothingLoggedTheWholeGoalRemains() {
        ApiClient alice = onboardedUser();

        JsonNode day = dashboard(alice, "2026-12-10");

        assertThat(day.get("localDate").asText()).isEqualTo("2026-12-10");
        assertThat(day.get("calorieGoal").asInt()).isEqualTo(2400);
        assertThat(day.get("eaten").asInt()).isZero();
        assertThat(day.get("burned").asInt()).isZero();
        assertThat(day.get("remaining").asInt()).isEqualTo(2400);
        assertThat(day.get("proteinG").asInt()).isZero();
        assertThat(day.get("proteinTargetG").asInt()).isEqualTo(180);
    }

    @Test
    void eachDayUsesTheGoalInEffectOnThatDay() {
        ApiClient alice = onboardedUser();

        editProfile(alice, "2026-12-10", 2100, 180);

        JsonNode dayBefore = dashboard(alice, "2026-12-09");
        JsonNode dayOfChange = dashboard(alice, "2026-12-10");
        assertThat(dayBefore.get("calorieGoal").asInt()).isEqualTo(2400);
        assertThat(dayBefore.get("remaining").asInt()).isEqualTo(2400);
        assertThat(dayOfChange.get("calorieGoal").asInt()).isEqualTo(2100);
        assertThat(dayOfChange.get("remaining").asInt()).isEqualTo(2100);
    }

    @Test
    void aClearedProteinTargetIsNull() {
        ApiClient alice = onboardedUser();

        editProfile(alice, "2026-12-10", 2400, null);

        assertThat(dashboard(alice, "2026-12-10").get("proteinTargetG").isNull()).isTrue();
    }

    @Test
    void thereIsNoDashboardBeforeTheFirstGoal() {
        ApiClient alice = onboardedUser();

        assertThat(alice.get("/api/dashboard?localDate=2026-12-03").getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void eachUserSeesOnlyTheirOwnDashboard() {
        ApiClient alice = onboardedUser("Alice", 2400);
        ApiClient bob = onboardedUser("Bob", 3000);

        assertThat(dashboard(alice, "2026-12-10").get("calorieGoal").asInt()).isEqualTo(2400);
        assertThat(dashboard(bob, "2026-12-10").get("calorieGoal").asInt()).isEqualTo(3000);
    }

    @Test
    void aUserWhoHasNotOnboardedHasNoDashboard() {
        onboardedUser();
        ApiClient carol = ApiClient.signedIn(port, "Carol");

        assertThat(carol.get("/api/dashboard?localDate=2026-12-10").getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void signedOutVisitorsAreTurnedAway() {
        assertThat(ApiClient.anonymous(port).get("/api/dashboard?localDate=2026-12-10").getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
    }
}
