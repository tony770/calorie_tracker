package com.calorietracker.profile;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;

/** Seam 1: the goal for a local date is the one in effect on that date (ADR-0010, user stories 8–9). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class CalorieGoalApiIT {

    @LocalServerPort
    int port;

    /** Onboarded on 2026-12-04 with a 2400 kcal goal. */
    ApiClient onboardedUser() {
        ApiClient user = ApiClient.signedIn(port, "Alice");
        user.post("/api/onboarding", OnboardingApiIT.onboarding());
        return user;
    }

    void changeGoal(ApiClient user, String today, int calorieGoal) {
        Map<String, Object> form = ProfileApiIT.edit();
        form.put("localDate", today);
        form.put("calorieGoal", calorieGoal);
        assertThat(user.put("/api/profile", form).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    int goalOn(ApiClient user, String localDate) {
        return json(user.get("/api/calorie-goal?localDate=" + localDate)).get("calorieGoal").asInt();
    }

    @Test
    void theOnboardingGoalAppliesFromTheOnboardingDate() {
        ApiClient alice = onboardedUser();

        assertThat(goalOn(alice, "2026-12-04")).isEqualTo(2400);
        assertThat(goalOn(alice, "2027-03-01")).isEqualTo(2400);
    }

    @Test
    void changingTheGoalTodayLeavesEarlierDaysUnchanged() {
        ApiClient alice = onboardedUser();

        changeGoal(alice, "2026-12-10", 2100);

        assertThat(goalOn(alice, "2026-12-04")).isEqualTo(2400);
        assertThat(goalOn(alice, "2026-12-09")).isEqualTo(2400);
        assertThat(goalOn(alice, "2026-12-10")).isEqualTo(2100);
        assertThat(goalOn(alice, "2026-12-25")).isEqualTo(2100);
    }

    @Test
    void changingTheGoalTwiceInADayKeepsTheLastOne() {
        ApiClient alice = onboardedUser();

        changeGoal(alice, "2026-12-10", 2100);
        changeGoal(alice, "2026-12-10", 2200);

        assertThat(goalOn(alice, "2026-12-09")).isEqualTo(2400);
        assertThat(goalOn(alice, "2026-12-10")).isEqualTo(2200);
    }

    @Test
    void aGoalSetOnAnEarlierTodayThanTheLatestChangeStillApplies() {
        ApiClient alice = onboardedUser();
        changeGoal(alice, "2026-12-10", 2100);

        // After moving to a zone further west, the client's today can be a day behind the last change.
        changeGoal(alice, "2026-12-09", 2100);

        assertThat(goalOn(alice, "2026-12-08")).isEqualTo(2400);
        assertThat(goalOn(alice, "2026-12-09")).isEqualTo(2100);
    }

    @Test
    void thereIsNoGoalBeforeTheUserOnboarded() {
        ApiClient alice = onboardedUser();

        assertThat(goalOn(alice, "2026-12-04")).isEqualTo(2400);
        assertThat(alice.get("/api/calorie-goal?localDate=2026-12-03").getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void eachUserSeesOnlyTheirOwnGoal() {
        ApiClient alice = onboardedUser();
        ApiClient bob = ApiClient.signedIn(port, "Bob");

        changeGoal(alice, "2026-12-10", 2100);

        assertThat(goalOn(alice, "2026-12-10")).isEqualTo(2100);
        assertThat(bob.get("/api/calorie-goal?localDate=2026-12-10").getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }
}
