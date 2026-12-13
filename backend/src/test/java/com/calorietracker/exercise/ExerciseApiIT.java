package com.calorietracker.exercise;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.TestcontainersConfiguration;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

/**
 * Seam 1: the exercise catalog (user stories 45–48). Global exercises are seeded and visible to every
 * user but changed by no one; a user's own exercises are theirs alone. One exercise per name, ignoring
 * case and extra spaces, so a movement's history never splits over spelling (story 47). Cross-user
 * isolation of own exercises by id is {@link ExerciseIsolationIT}.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("test")
class ExerciseApiIT {

    @LocalServerPort
    int port;

    ApiClient user(String name) {
        return ApiClient.signedIn(port, name);
    }

    static Map<String, Object> exercise(String name, String type, Integer defaultRestSeconds) {
        Map<String, Object> body = new HashMap<>();
        body.put("name", name);
        body.put("type", type);
        body.put("defaultRestSeconds", defaultRestSeconds);
        return body;
    }

    static JsonNode named(ApiClient user, String name) {
        return StreamSupport.stream(json(user.get("/api/exercises")).spliterator(), false)
                .filter(exercise -> exercise.get("name").asText().equals(name))
                .findFirst()
                .orElseThrow(() -> new AssertionError("No exercise named " + name));
    }

    @Test
    void theGlobalCatalogIsVisibleToEveryUser() {
        JsonNode alicesBench = named(user("Alice"), "Bench press");
        JsonNode bobsBench = named(user("Bob"), "Bench press");

        assertThat(alicesBench.get("id").asLong()).isEqualTo(bobsBench.get("id").asLong());
        assertThat(alicesBench.get("type").asText()).isEqualTo("weighted");
        assertThat(alicesBench.get("custom").asBoolean()).isFalse();
        assertThat(named(user("Carol"), "Pull-up").get("type").asText()).isEqualTo("bodyweight");
        assertThat(named(user("Carol"), "Dumbbell curl").get("type").asText()).isEqualTo("dumbbell");
    }

    @Test
    void anyoneCanReadAGlobalExerciseById() {
        ApiClient alice = user("Alice");
        long id = named(alice, "Deadlift").get("id").asLong();

        ResponseEntity<String> read = user("Bob").get("/api/exercises/" + id);

        assertThat(read.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(json(read).get("name").asText()).isEqualTo("Deadlift");
    }

    @Test
    void theListIsSortedByNameIgnoringCase() {
        ApiClient alice = user("Alice");
        alice.post("/api/exercises", exercise("aardvark carry", "weighted", null));

        List<String> names = json(alice.get("/api/exercises")).findValuesAsText("name");

        assertThat(names.getFirst()).isEqualTo("aardvark carry");
        assertThat(names).isSortedAccordingTo(String.CASE_INSENSITIVE_ORDER);
    }

    @Test
    void aUserCreatesTheirOwnExerciseWithATypeAndRestTime() {
        ApiClient alice = user("Alice");

        ResponseEntity<String> created = alice.post("/api/exercises", exercise("Zercher squat", "weighted", 180));

        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode body = json(created);
        assertThat(body.get("name").asText()).isEqualTo("Zercher squat");
        assertThat(body.get("type").asText()).isEqualTo("weighted");
        assertThat(body.get("defaultRestSeconds").asInt()).isEqualTo(180);
        assertThat(body.get("custom").asBoolean()).isTrue();
        assertThat(named(alice, "Zercher squat").get("id").asLong()).isEqualTo(body.get("id").asLong());
    }

    @Test
    void theRestTimeIsOptional() {
        ApiClient alice = user("Alice");

        JsonNode body = json(alice.post("/api/exercises", exercise("Sled push", "weighted", null)));

        assertThat(body.get("defaultRestSeconds").isNull()).isTrue();
    }

    @Test
    void aNameIsStoredTrimmedWithSingleSpaces() {
        JsonNode body = json(user("Alice").post("/api/exercises", exercise("  Landmine   press ", "weighted", null)));

        assertThat(body.get("name").asText()).isEqualTo("Landmine press");
    }

    @Test
    void ownExercisesAreVisibleOnlyToTheirOwner() {
        ApiClient alice = user("Alice");
        ApiClient bob = user("Bob");
        alice.post("/api/exercises", exercise("Alice's secret lift", "dumbbell", null));

        assertThat(json(alice.get("/api/exercises")).findValuesAsText("name")).contains("Alice's secret lift");
        assertThat(json(bob.get("/api/exercises")).findValuesAsText("name")).doesNotContain("Alice's secret lift");
    }

    @Test
    void twoUsersCanEachHaveAnExerciseWithTheSameName() {
        assertThat(user("Alice").post("/api/exercises", exercise("Pendlay row", "weighted", null)).getStatusCode())
                .isEqualTo(HttpStatus.CREATED);
        assertThat(user("Bob").post("/api/exercises", exercise("Pendlay row", "weighted", null)).getStatusCode())
                .isEqualTo(HttpStatus.CREATED);
    }

    @Test
    void aNameAGlobalExerciseHasIsTakenIgnoringCaseAndSpaces() {
        ApiClient alice = user("Alice");

        for (String name : List.of("Bench press", "bench PRESS", " Bench   press ")) {
            assertThat(alice.post("/api/exercises", exercise(name, "weighted", null)).getStatusCode())
                    .as(name)
                    .isEqualTo(HttpStatus.CONFLICT);
        }
        assertThat(json(alice.get("/api/exercises")).findValuesAsText("name"))
                .filteredOn(name -> name.equalsIgnoreCase("bench press"))
                .containsExactly("Bench press");
    }

    @Test
    void aNameTheUserAlreadyHasIsTakenIgnoringCase() {
        ApiClient alice = user("Alice");
        alice.post("/api/exercises", exercise("Spider curl", "dumbbell", null));

        assertThat(alice.post("/api/exercises", exercise("SPIDER CURL", "weighted", null)).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void theOwnerEditsNameTypeAndRestTime() {
        ApiClient alice = user("Alice");
        long id = json(alice.post("/api/exercises", exercise("Ring dip", "weighted", null))).get("id").asLong();

        ResponseEntity<String> updated = alice.put("/api/exercises/" + id, exercise("Ring dips", "bodyweight", 90));

        assertThat(updated.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode read = json(alice.get("/api/exercises/" + id));
        assertThat(read.get("name").asText()).isEqualTo("Ring dips");
        assertThat(read.get("type").asText()).isEqualTo("bodyweight");
        assertThat(read.get("defaultRestSeconds").asInt()).isEqualTo(90);
    }

    @Test
    void anExerciseCanBeRenamedToADifferentCaseOfItsOwnName() {
        ApiClient alice = user("Alice");
        long id = json(alice.post("/api/exercises", exercise("jefferson curl", "weighted", null))).get("id").asLong();

        assertThat(alice.put("/api/exercises/" + id, exercise("Jefferson curl", "weighted", null)).getStatusCode())
                .isEqualTo(HttpStatus.OK);
    }

    @Test
    void renamingOntoATakenNameIsAConflictAndChangesNothing() {
        ApiClient alice = user("Alice");
        alice.post("/api/exercises", exercise("Seal row", "weighted", null));
        long id = json(alice.post("/api/exercises", exercise("Kroc row", "dumbbell", null))).get("id").asLong();

        assertThat(alice.put("/api/exercises/" + id, exercise("seal row", "dumbbell", null)).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(alice.put("/api/exercises/" + id, exercise("DEADLIFT", "dumbbell", null)).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(json(alice.get("/api/exercises/" + id)).get("name").asText()).isEqualTo("Kroc row");
    }

    @Test
    void theOwnerDeletesTheirExercise() {
        ApiClient alice = user("Alice");
        long id = json(alice.post("/api/exercises", exercise("Typo squatt", "weighted", null))).get("id").asLong();

        assertThat(alice.delete("/api/exercises/" + id).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(alice.get("/api/exercises/" + id).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void aGlobalExerciseCannotBeChangedOrDeleted() {
        ApiClient alice = user("Alice");
        long id = named(alice, "Back squat").get("id").asLong();
        String before = alice.get("/api/exercises/" + id).getBody();

        assertThat(alice.put("/api/exercises/" + id, exercise("My squat", "dumbbell", 60)).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(alice.delete("/api/exercises/" + id).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(alice.get("/api/exercises/" + id).getBody()).isEqualTo(before);
    }

    @Test
    void anInvalidExerciseIsRejectedAndChangesNothing() {
        ApiClient alice = user("Alice");
        int before = json(alice.get("/api/exercises")).size();
        Map<String, Object> missingType = exercise("Valid name", null, null);

        for (Map<String, Object> invalid : List.of(
                exercise(null, "weighted", null),
                exercise("", "weighted", null),
                exercise("   ", "weighted", null),
                exercise("x".repeat(81), "weighted", null),
                missingType,
                exercise("Valid name", "kettlebell", null),
                exercise("Valid name", "weighted", 14),
                exercise("Valid name", "weighted", 901))) {
            assertThat(alice.post("/api/exercises", invalid).getStatusCode())
                    .as("%s", invalid)
                    .isEqualTo(HttpStatus.BAD_REQUEST);
        }
        assertThat(json(alice.get("/api/exercises")).size()).isEqualTo(before);
    }

    @Test
    void anInvalidEditIsRejectedAndChangesNothing() {
        ApiClient alice = user("Alice");
        long id = json(alice.post("/api/exercises", exercise("Nordic curl", "bodyweight", 120))).get("id").asLong();
        String before = alice.get("/api/exercises/" + id).getBody();

        for (Map<String, Object> invalid : List.of(
                exercise("", "bodyweight", 120),
                exercise("Nordic curl", "machine", 120),
                exercise("Nordic curl", "bodyweight", 0))) {
            assertThat(alice.put("/api/exercises/" + id, invalid).getStatusCode())
                    .as("%s", invalid)
                    .isEqualTo(HttpStatus.BAD_REQUEST);
        }
        assertThat(alice.get("/api/exercises/" + id).getBody()).isEqualTo(before);
    }

    @Test
    void signedOutVisitorsCannotListExercises() {
        assertThat(ApiClient.anonymous(port).get("/api/exercises").getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }
}
