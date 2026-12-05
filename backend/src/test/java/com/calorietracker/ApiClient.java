package com.calorietracker;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.HttpCookie;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestClient;

/**
 * A browser-like HTTP client for Seam 1 tests: it keeps the cookies the app sets (session and CSRF)
 * and, like the Angular client, echoes the XSRF-TOKEN cookie in the X-XSRF-TOKEN header on
 * state-changing requests. It never throws on error statuses, so tests can assert on them.
 *
 * <p>Cookies are handled by hand because the session cookie is Secure and tests talk plain HTTP.
 */
public final class ApiClient {

    private static final ObjectMapper JSON = new ObjectMapper();

    private final RestClient http;
    private final Map<String, String> cookies = new LinkedHashMap<>();

    private ApiClient(int port) {
        this.http = RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .defaultStatusHandler(status -> true, (request, response) -> {})
                .build();
    }

    /** A visitor with no session. */
    public static ApiClient anonymous(int port) {
        return new ApiClient(port);
    }

    /** A visitor signed in through the test-only login as a new user with this display name. */
    public static ApiClient signedIn(int port, String name) {
        ApiClient client = new ApiClient(port);
        client.signInAs("test-" + UUID.randomUUID(), name);
        return client;
    }

    /** Signs in through the test-only login as the user with this Google subject. */
    public ResponseEntity<String> signInAs(String subject, String name) {
        ResponseEntity<String> response = post(
                "/api/test-login",
                Map.of("subject", subject, "email", subject + "@example.test", "name", name));
        if (!response.getStatusCode().is2xxSuccessful()) {
            throw new IllegalStateException("Test login failed: " + response.getStatusCode());
        }
        return response;
    }

    /** The response body as JSON, so tests assert on fields rather than on text. */
    public static JsonNode json(ResponseEntity<String> response) {
        try {
            return JSON.readTree(response.getBody());
        } catch (JsonProcessingException e) {
            throw new AssertionError("Response is not JSON: " + response.getBody(), e);
        }
    }

    public ResponseEntity<String> get(String path) {
        return exchange(HttpMethod.GET, path, null);
    }

    public ResponseEntity<String> post(String path, Object body) {
        return exchange(HttpMethod.POST, path, body);
    }

    public ResponseEntity<String> put(String path, Object body) {
        return exchange(HttpMethod.PUT, path, body);
    }

    public ResponseEntity<String> delete(String path) {
        return exchange(HttpMethod.DELETE, path, null);
    }

    /** Sends a state-changing request without the CSRF header, as a forged cross-site request would. */
    public ResponseEntity<String> postWithoutCsrfToken(String path, Object body) {
        return send(HttpMethod.POST, path, body, false);
    }

    /** Drops every cookie except the session, so a request carries only the session. */
    public ApiClient withOnlySessionCookie() {
        cookies.keySet().retainAll(List.of("SESSION"));
        return this;
    }

    /** Gives another client this client's session cookie, as if it had been copied off the device. */
    public void copySessionTo(ApiClient other) {
        other.cookies.put("SESSION", cookies.get("SESSION"));
    }

    /** The cookie as the app last set it (raw Set-Cookie header), for checking its attributes. */
    public String lastSetCookieHeader(ResponseEntity<?> response, String name) {
        return response.getHeaders().getOrEmpty(HttpHeaders.SET_COOKIE).stream()
                .filter(header -> header.startsWith(name + "="))
                .reduce((first, second) -> second)
                .orElseThrow(() -> new AssertionError("No " + name + " cookie set; headers: " + response.getHeaders()));
    }

    private ResponseEntity<String> exchange(HttpMethod method, String path, Object body) {
        boolean stateChanging = method != HttpMethod.GET && method != HttpMethod.HEAD;
        if (stateChanging && !cookies.containsKey("XSRF-TOKEN")) {
            // A page load gives the browser its CSRF cookie; do the same before the first write.
            send(HttpMethod.GET, "/api/status", null, false);
        }
        return send(method, path, body, stateChanging);
    }

    private ResponseEntity<String> send(HttpMethod method, String path, Object body, boolean withCsrfHeader) {
        RestClient.RequestBodySpec request = http.method(method).uri(path).headers(headers -> {
            if (!cookies.isEmpty()) {
                headers.set(HttpHeaders.COOKIE, cookies.entrySet().stream()
                        .map(cookie -> cookie.getKey() + "=" + cookie.getValue())
                        .collect(Collectors.joining("; ")));
            }
            if (withCsrfHeader && cookies.containsKey("XSRF-TOKEN")) {
                headers.set("X-XSRF-TOKEN", cookies.get("XSRF-TOKEN"));
            }
        });
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).body(body);
        }
        ResponseEntity<String> response = request.retrieve().toEntity(String.class);
        rememberCookies(response);
        return response;
    }

    private void rememberCookies(ResponseEntity<?> response) {
        for (String header : response.getHeaders().getOrEmpty(HttpHeaders.SET_COOKIE)) {
            for (HttpCookie cookie : HttpCookie.parse(header)) {
                if (cookie.getMaxAge() == 0 || cookie.getValue().isEmpty()) {
                    cookies.remove(cookie.getName());
                } else {
                    cookies.put(cookie.getName(), cookie.getValue());
                }
            }
        }
    }
}
