package com.calorietracker.weight;

import static com.calorietracker.ApiClient.json;
import static com.calorietracker.weight.WeighInApiIT.ONBOARDING_DATE;
import static com.calorietracker.weight.WeighInApiIT.onboardedUser;
import static com.calorietracker.weight.WeighInApiIT.weighIn;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Map;
import java.util.stream.StreamSupport;
import org.assertj.core.api.ListAssert;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

/**
 * Seam 1: the weight trend is derived from weigh-ins on every read (ADR-0006), so editing or deleting
 * a weigh-in changes it (user story 42). The EMA itself is unit-tested in {@code TrendWeightTest}.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class WeightTrendApiIT {

    /** A week after onboarding (Dec 4). */
    static final String AS_OF = "2026-12-11";

    @LocalServerPort
    int port;

    /** Onboarded with 80 kg on Dec 4, then 81 kg on Dec 5: trends 80 and 80.1. */
    ApiClient aliceWithTwoWeighIns() {
        ApiClient alice = onboardedUser(port, "Alice", 80.0);
        alice.post("/api/weigh-ins", weighIn("2026-12-05", 81.0));
        return alice;
    }

    JsonNode trendOf(ApiClient user) {
        return json(user.get("/api/weight-trend?localDate=" + AS_OF));
    }

    /** Each point's {@code field} as a decimal, to assert on with {@link #kg}. */
    static ListAssert<BigDecimal> assertThatKgs(JsonNode trend, String field) {
        return assertThat(StreamSupport.stream(trend.get("points").spliterator(), false)
                .map(point -> point.get(field).decimalValue())
                .toList())
                .usingElementComparator(BigDecimal::compareTo);
    }

    static BigDecimal[] kg(String... values) {
        return Arrays.stream(values).map(BigDecimal::new).toArray(BigDecimal[]::new);
    }

    @Test
    void eachWeighInComesWithItsTrendOldestFirst() {
        JsonNode trend = trendOf(aliceWithTwoWeighIns());

        JsonNode points = trend.get("points");
        assertThat(points.findValuesAsText("localDate")).containsExactly(ONBOARDING_DATE, "2026-12-05");
        assertThatKgs(trend, "weightKg").containsExactly(kg("80", "81"));
        assertThat(points.get(0).get("id").asLong()).isPositive();
        assertThatKgs(trend, "trendKg").containsExactly(kg("80", "80.1"));
    }

    @Test
    void editingAWeighInChangesTheReturnedTrend() {
        ApiClient alice = aliceWithTwoWeighIns();
        long dec5 = trendOf(alice).get("points").get(1).get("id").asLong();

        alice.put("/api/weigh-ins/" + dec5, Map.of("weightKg", 82.0));

        assertThatKgs(trendOf(alice), "trendKg").containsExactly(kg("80", "80.2"));
    }

    @Test
    void deletingAWeighInTakesItOutOfTheTrend() {
        ApiClient alice = aliceWithTwoWeighIns();
        long dec4 = trendOf(alice).get("points").get(0).get("id").asLong();

        alice.delete("/api/weigh-ins/" + dec4);

        JsonNode trend = trendOf(alice);
        assertThat(trend.get("points").findValuesAsText("localDate")).containsExactly("2026-12-05");
        assertThatKgs(trend, "trendKg").containsExactly(kg("81"));
    }

    @Test
    void theChangeIsOverTheDaysBeforeTheGivenLocalDate() {
        JsonNode trend = trendOf(aliceWithTwoWeighIns());

        // Dec 11's trend is Dec 5's, 80.1; Dec 4's is 80. Nothing goes back 30 days.
        assertThat(trend.get("change7Kg").decimalValue()).isEqualByComparingTo("0.1");
        assertThat(trend.get("change30Kg").isNull()).isTrue();
    }

    @Test
    void aUserWithNoWeighInsHasAnEmptyTrend() {
        ApiClient carol = ApiClient.signedIn(port, "Carol");

        JsonNode trend = trendOf(carol);

        assertThat(trend.get("points")).isEmpty();
        assertThat(trend.get("change7Kg").isNull()).isTrue();
    }

    @Test
    void eachUserSeesOnlyTheTrendOfTheirOwnWeighIns() {
        aliceWithTwoWeighIns();
        ApiClient bob = onboardedUser(port, "Bob", 90.0);

        assertThatKgs(trendOf(bob), "trendKg").containsExactly(kg("90"));
    }
}
