package com.calorietracker.profile;

import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.TestcontainersConfiguration;
import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;

/**
 * Seam 1, below HTTP: what a submit that loses the onboarding race runs into. Over HTTP the race shows
 * up only on some runs ({@code OnboardingApiIT}); calling the insert twice reproduces it every time.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class ProfileInsertsIT {

    @Autowired
    ProfileInserts profileInserts;

    @Autowired
    JdbcClient db;

    long newUser() {
        return db.sql("""
                INSERT INTO users (google_subject, email, display_name)
                VALUES (:subject, 'alice@example.com', 'Alice')
                RETURNING id
                """)
                .param("subject", "test-" + UUID.randomUUID())
                .query(Long.class)
                .single();
    }

    Map<String, Object> profileOf(long userId) {
        return db.sql("SELECT display_units, height_cm, time_zone, protein_target_g FROM profiles WHERE user_id = :userId")
                .param("userId", userId)
                .query()
                .singleRow();
    }

    @Test
    void theFirstInsertCreatesTheProfile() {
        long alice = newUser();

        assertThat(profileInserts.insertIfAbsent(alice, "metric", new BigDecimal("170.0"), "Europe/London", 120))
                .isTrue();

        assertThat(profileOf(alice))
                .containsEntry("display_units", "metric")
                .containsEntry("time_zone", "Europe/London")
                .containsEntry("protein_target_g", 120);
    }

    @Test
    void aSecondInsertForTheSameUserReportsItAndChangesNothing() {
        long alice = newUser();
        profileInserts.insertIfAbsent(alice, "metric", new BigDecimal("170.0"), "Europe/London", 120);

        boolean inserted =
                profileInserts.insertIfAbsent(alice, "imperial", new BigDecimal("180.3"), "America/New_York", null);

        assertThat(inserted).isFalse();
        assertThat(profileOf(alice))
                .containsEntry("display_units", "metric")
                .containsEntry("time_zone", "Europe/London")
                .containsEntry("protein_target_g", 120);
        assertThat((BigDecimal) profileOf(alice).get("height_cm")).isEqualByComparingTo("170.0");
    }
}
