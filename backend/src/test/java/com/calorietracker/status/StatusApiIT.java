package com.calorietracker.status;

import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/** Seam 1: real HTTP requests against the running app, backed by real Postgres. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class StatusApiIT {

    /** The response shape an API client sees. */
    record Status(String message) {}

    @Autowired
    TestRestTemplate http;

    @Test
    void statusEndpointReturnsTheMessageStoredInPostgres() {
        ResponseEntity<Status> response = http.getForEntity("/api/status", Status.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody().message()).isEqualTo("Calorie tracker is up and connected to Postgres");
    }

    @Test
    void openApiDocumentDescribesTheStatusEndpoint() {
        ResponseEntity<String> response = http.getForEntity("/v3/api-docs", String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).contains("\"/api/status\"");
    }
}
