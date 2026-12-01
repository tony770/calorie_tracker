package com.calorietracker.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/** Seam 1: without the test profile (as in every real deployment) the test login does not exist. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class NoTestLoginOutsideTestProfileIT {

    @LocalServerPort
    int port;

    @Test
    void theTestLoginCannotSignAnyoneIn() {
        ApiClient visitor = ApiClient.anonymous(port);

        ResponseEntity<String> attempt = visitor.post(
                "/api/test-login", Map.of("subject", "intruder", "email", "x@example.test", "name", "Intruder"));

        assertThat(attempt.getStatusCode().is2xxSuccessful()).isFalse();
        assertThat(visitor.get("/api/me").getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }
}
