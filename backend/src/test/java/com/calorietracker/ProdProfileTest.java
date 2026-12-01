package com.calorietracker;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;

/** Deploys run with the prod profile: they must never fall back to local defaults or allow the test login. */
class ProdProfileTest {

    /** A database that is never reached: every check here fails before the app connects. */
    private static final String[] UNUSED_DATABASE = {
        "--SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:1/unused",
        "--SPRING_DATASOURCE_USERNAME=unused",
        "--SPRING_DATASOURCE_PASSWORD=unused",
    };

    private static final String[] UNUSED_GOOGLE_CLIENT = {"--GOOGLE_CLIENT_ID=unused", "--GOOGLE_CLIENT_SECRET=unused"};

    @Test
    void prodProfileRefusesToStartWithoutDatabaseEnvironmentVariables() {
        assumeTrue(System.getenv("SPRING_DATASOURCE_URL") == null, "SPRING_DATASOURCE_URL is set in this shell");

        assertThatThrownBy(() -> start(new String[] {"prod"}))
                .hasStackTraceContaining("SPRING_DATASOURCE_URL");
    }

    @Test
    void prodProfileRefusesToStartWithoutGoogleClientCredentials() {
        assumeTrue(System.getenv("GOOGLE_CLIENT_ID") == null, "GOOGLE_CLIENT_ID is set in this shell");

        assertThatThrownBy(() -> start(new String[] {"prod"}, UNUSED_DATABASE))
                .hasStackTraceContaining("GOOGLE_CLIENT_ID")
                .hasStackTraceContaining("GOOGLE_CLIENT_SECRET");
    }

    @Test
    void theTestLoginCannotBeEnabledAlongsideProd() {
        assertThatThrownBy(() -> start(new String[] {"prod", "test"}, UNUSED_DATABASE, UNUSED_GOOGLE_CLIENT))
                .hasStackTraceContaining("test login");
    }

    @Test
    void theTestLoginCannotBeEnabledOnRailwayEvenWithoutProd() {
        // e.g. a Railway variable SPRING_PROFILES_ACTIVE=test replacing the image's prod profile
        assertThatThrownBy(() -> start(
                        new String[] {"test"},
                        UNUSED_DATABASE,
                        UNUSED_GOOGLE_CLIENT,
                        new String[] {"--RAILWAY_ENVIRONMENT_NAME=production"}))
                .hasStackTraceContaining("test login");
    }

    private static void start(String[] profiles, String[]... argumentGroups) {
        SpringApplication app = new SpringApplication(CalorieTrackerApplication.class);
        app.setAdditionalProfiles(profiles);
        String[] arguments = Stream.concat(Stream.of("--server.port=0"), Stream.of(argumentGroups).flatMap(Stream::of))
                .toArray(String[]::new);
        app.run(arguments).close();
    }
}
