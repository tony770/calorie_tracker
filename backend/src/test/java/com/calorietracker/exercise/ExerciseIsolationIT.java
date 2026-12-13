package com.calorietracker.exercise;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.CrossUserIsolationContract;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/** User story 12 for own exercises: another user's exercise id is not found for read, update and delete. */
class ExerciseIsolationIT extends CrossUserIsolationContract {

    @Override
    protected OwnedResource create(ApiClient owner, String marker) {
        ResponseEntity<String> created = owner.post("/api/exercises", Map.of("name", marker, "type", "weighted"));
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return new OwnedResource("/api/exercises/" + json(created).get("id").asLong(), marker);
    }

    @Override
    protected ResponseEntity<String> update(ApiClient user, String path) {
        return user.put(path, Map.of("name", "Renamed by someone else", "type", "dumbbell"));
    }

    @Override
    protected String listPath() {
        return "/api/exercises";
    }
}
