package com.calorietracker.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.TestcontainersConfiguration;
import java.util.List;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/**
 * Seam 1: the Angular router owns paths like /profile. A browser opening or reloading one gets the app,
 * which then shows the right screen; API clients still get real 404s.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class AppRoutesIT {

    @Autowired
    TestRestTemplate http;

    ResponseEntity<String> get(String path, MediaType accept) {
        HttpHeaders headers = new HttpHeaders();
        headers.setAccept(List.of(accept));
        return http.exchange(path, HttpMethod.GET, new HttpEntity<>(headers), String.class);
    }

    @Test
    void aBrowserOpeningAnAppRouteGetsTheApp() {
        ResponseEntity<String> page = get("/profile", MediaType.TEXT_HTML);

        assertThat(page.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(page.getBody()).contains("test-app-shell");
    }

    @Test
    void aMissingFileIsStillNotFound() {
        assertThat(get("/missing-chunk.js", MediaType.TEXT_HTML).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void anUnknownApiPathIsNeverTheApp() {
        ResponseEntity<String> response = get("/api/status/nope", MediaType.TEXT_HTML);

        assertThat(Objects.toString(response.getBody(), "")).doesNotContain("test-app-shell");
    }
}
