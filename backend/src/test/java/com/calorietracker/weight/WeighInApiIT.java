package com.calorietracker.weight;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

/**
 * Seam 1: weigh-ins belong to one user. So far they can only be listed; a {@code WeighInIsolationIT}
 * extending {@link com.calorietracker.CrossUserIsolationContract} arrives with weigh-in read, update and
 * delete by id (ticket 07).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class WeighInApiIT {

    @LocalServerPort
    int port;

    /** Onboards a new user, whose onboarding weight becomes their first weigh-in. */
    ApiClient onboardedUser(String name, double weightKg) {
        ApiClient user = ApiClient.signedIn(port, name);
        user.post("/api/onboarding", Map.of(
                "displayUnits", "metric",
                "weightKg", weightKg,
                "heightCm", 175.0,
                "calorieGoal", 2200,
                "timeZone", "Europe/Berlin",
                "localDate", "2026-12-04",
                "loggedAt", "2026-12-04T08:00:00Z"));
        return user;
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
}
