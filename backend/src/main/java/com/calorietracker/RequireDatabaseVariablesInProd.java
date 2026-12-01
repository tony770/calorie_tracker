package com.calorietracker;

import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.ConfigurableEnvironment;

/**
 * In the prod profile the database connection must come from environment variables.
 * Without this, a missing variable would silently fall back to the localhost defaults in application.yml.
 * Spring checks required properties before the context starts and names any that are missing.
 * Registered in META-INF/spring.factories so it applies however the app is launched.
 */
class RequireDatabaseVariablesInProd implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        ConfigurableEnvironment environment = context.getEnvironment();
        if (environment.matchesProfiles("prod")) {
            environment.setRequiredProperties(
                    "SPRING_DATASOURCE_URL", "SPRING_DATASOURCE_USERNAME", "SPRING_DATASOURCE_PASSWORD");
        }
    }
}
