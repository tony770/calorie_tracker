package com.calorietracker;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;

/** Deploys run with the prod profile: they must never fall back to the local postgres/postgres defaults. */
class ProdProfileTest {

    @Test
    void prodProfileRefusesToStartWithoutDatabaseEnvironmentVariables() {
        assumeTrue(System.getenv("SPRING_DATASOURCE_URL") == null, "SPRING_DATASOURCE_URL is set in this shell");

        SpringApplication app = new SpringApplication(CalorieTrackerApplication.class);
        app.setAdditionalProfiles("prod");

        assertThatThrownBy(() -> app.run("--server.port=0"))
                .hasStackTraceContaining("SPRING_DATASOURCE_URL");
    }
}
