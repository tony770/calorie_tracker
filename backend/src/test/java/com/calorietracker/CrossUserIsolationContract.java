package com.calorietracker;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

/**
 * Reusable Seam 1 test pattern for user story 12: one user's resources are invisible to every other user.
 *
 * <p>Every user-owned resource gets a subclass named {@code <Resource>IsolationIT} that says how to create
 * one, how to update it, and (if it has one) its list endpoint. The contract then checks that another user
 * gets "not found", never "forbidden" (which would confirm the resource exists), for read, update and
 * delete, that the owner's resource is left untouched, and that it never appears in the other user's list.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
public abstract class CrossUserIsolationContract {

    /** A resource as its owner sees it: where it lives, and text that appears only in its representation. */
    public record OwnedResource(String path, String marker) {}

    @LocalServerPort
    int port;

    private ApiClient owner;
    private ApiClient otherUser;
    private OwnedResource resource;

    /** Creates the resource as {@code owner}, asserting it succeeded. Use {@code marker} in its content. */
    protected abstract OwnedResource create(ApiClient owner, String marker);

    /** Sends a valid update (PUT or PATCH, whichever the resource supports) to {@code path} as {@code user}. */
    protected abstract ResponseEntity<String> update(ApiClient user, String path);

    /** The path that lists this kind of resource for the signed-in user, or null if there is none. */
    protected abstract String listPath();

    @BeforeEach
    void ownerCreatesAResource() {
        owner = ApiClient.signedIn(port, "Owner");
        otherUser = ApiClient.signedIn(port, "Other user");
        resource = create(owner, "owned-by-owner-" + System.nanoTime());
        assertThat(owner.get(resource.path()).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void anotherUserCannotReadIt() {
        assertThat(otherUser.get(resource.path()).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void anotherUserCannotUpdateIt() {
        String before = owner.get(resource.path()).getBody();

        assertThat(update(otherUser, resource.path()).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(owner.get(resource.path()).getBody()).isEqualTo(before);
    }

    @Test
    void anotherUserCannotDeleteIt() {
        assertThat(otherUser.delete(resource.path()).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(owner.get(resource.path()).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void itNeverAppearsInAnotherUsersList() {
        String list = listPath();
        if (list == null) {
            return;
        }
        assertThat(owner.get(list).getBody()).contains(resource.marker());

        ResponseEntity<String> othersList = otherUser.get(list);
        assertThat(othersList.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(othersList.getBody()).doesNotContain(resource.marker());
    }

    @Test
    void signedOutVisitorsCannotReachIt() {
        ApiClient visitor = ApiClient.anonymous(port);

        assertThat(visitor.get(resource.path()).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }
}
