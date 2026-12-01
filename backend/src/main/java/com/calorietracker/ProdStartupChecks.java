package com.calorietracker;

import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.ConfigurableEnvironment;

/**
 * Checks that run before anything else starts:
 * <ul>
 *   <li>The test-only login (the "test" profile) never runs in a deployment: not alongside prod, and not
 *       on Railway at all, even if a variable replaced the image's prod profile with test.</li>
 *   <li>In prod, the database and Google OAuth client must come from environment variables. Without
 *       this, a missing variable would silently fall back to the local defaults in application.yml.
 *       Spring checks required properties before the context starts and names any that are missing.</li>
 * </ul>
 * Registered in META-INF/spring.factories so it applies however the app is launched.
 */
class ProdStartupChecks implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    /** Set by Railway in every deployment. */
    static final String RAILWAY_MARKER = "RAILWAY_ENVIRONMENT_NAME";

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        ConfigurableEnvironment environment = context.getEnvironment();
        boolean deployed = environment.matchesProfiles("prod") || environment.containsProperty(RAILWAY_MARKER);
        if (deployed && environment.matchesProfiles("test")) {
            throw new IllegalStateException("The test profile is active in a deployment. It enables the test login,"
                    + " which signs anyone in without Google; it must never run in production.");
        }
        if (environment.matchesProfiles("prod")) {
            environment.setRequiredProperties(
                    "SPRING_DATASOURCE_URL", "SPRING_DATASOURCE_USERNAME", "SPRING_DATASOURCE_PASSWORD",
                    "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET");
        }
    }
}
