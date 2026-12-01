package com.calorietracker.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

/** Seam 1: signing in, staying signed in, CSRF, and signing out, through real HTTP and real Postgres. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class AuthApiIT {

    @LocalServerPort
    int port;

    @Test
    void apiRequestsWithoutASessionAreRejected() {
        ApiClient visitor = ApiClient.anonymous(port);

        assertThat(visitor.get("/api/me").getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void statusStaysPublicForTheHealthCheck() {
        ApiClient visitor = ApiClient.anonymous(port);

        assertThat(visitor.get("/api/status").getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void signedInUserSeesTheirOwnAccount() {
        ApiClient alice = ApiClient.signedIn(port, "Alice");

        ResponseEntity<String> me = alice.get("/api/me");

        assertThat(me.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(me.getBody()).contains("\"name\":\"Alice\"");
    }

    @Test
    void signingInAgainWithTheSameGoogleAccountReturnsTheSameUserWithUpdatedDetails() {
        String subject = "google-" + UUID.randomUUID();
        ApiClient phone = ApiClient.anonymous(port);
        phone.signInAs(subject, "Alice");

        ApiClient laptop = ApiClient.anonymous(port);
        laptop.signInAs(subject, "Alice Smith");

        assertThat(laptop.get("/api/me").getBody()).contains("\"name\":\"Alice Smith\"");
        assertThat(phone.get("/api/me").getBody()).contains("\"name\":\"Alice Smith\"");
    }

    @Test
    void sessionCookieIsHttpOnlySecureLaxAndOutlivesTheBrowser() {
        ApiClient visitor = ApiClient.anonymous(port);

        ResponseEntity<String> login = visitor.signInAs("google-" + UUID.randomUUID(), "Alice");

        String cookie = visitor.lastSetCookieHeader(login, "SESSION");
        assertThat(cookie).contains("HttpOnly").contains("Secure").contains("SameSite=Lax");
        assertThat(cookie).contains("Max-Age=2592000"); // 30 days
    }

    @Test
    void theSessionCookieAloneKeepsTheUserSignedIn() {
        ApiClient alice = ApiClient.signedIn(port, "Alice").withOnlySessionCookie();

        assertThat(alice.get("/api/me").getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void stateChangingRequestsWithoutTheCsrfTokenAreRejected() {
        ApiClient alice = ApiClient.signedIn(port, "Alice");

        ResponseEntity<String> forged = alice.postWithoutCsrfToken("/api/logout", null);

        assertThat(forged.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(alice.get("/api/me").getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void signingOutEndsTheSessionOnTheServer() {
        ApiClient alice = ApiClient.signedIn(port, "Alice");
        ApiClient stolenCookie = ApiClient.anonymous(port);
        alice.copySessionTo(stolenCookie);

        ResponseEntity<String> logout = alice.post("/api/logout", null);

        assertThat(logout.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(alice.get("/api/me").getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(stolenCookie.get("/api/me").getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void signInStartsAtGoogle() {
        ApiClient visitor = ApiClient.anonymous(port);

        ResponseEntity<String> start = visitor.get("/oauth2/authorization/google");

        assertThat(start.getStatusCode()).isEqualTo(HttpStatus.FOUND);
        assertThat(start.getHeaders().getFirst(HttpHeaders.LOCATION))
                .startsWith("https://accounts.google.com/o/oauth2/v2/auth")
                .contains("scope=openid%20email%20profile")
                .contains("redirect_uri=http://localhost:" + port + "/login/oauth2/code/google");
    }
}
