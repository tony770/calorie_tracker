package com.calorietracker.weight;

import static com.calorietracker.ApiClient.json;
import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.CrossUserIsolationContract;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/**
 * User story 12 for weigh-ins: another user's weigh-in id is not found for read, update and delete.
 * The marker is a weight no other test user has, so it identifies the owner's weigh-in in a list.
 */
class WeighInIsolationIT extends CrossUserIsolationContract {

    @Override
    protected OwnedResource create(ApiClient owner, String marker) {
        // The contract's marker is text, which a weigh-in can't hold, so derive a weight from it: 100.1 to 899.9.
        int hash = marker.hashCode();
        String weightKg = (100 + Math.floorMod(hash, 800)) + "." + (1 + Math.floorMod(hash, 9));
        ResponseEntity<String> saved = owner.post("/api/weigh-ins", Map.of(
                "localDate", "2026-12-05",
                "loggedAt", "2026-12-05T07:30:00Z",
                "weightKg", weightKg));
        assertThat(saved.getStatusCode()).isEqualTo(HttpStatus.OK);
        return new OwnedResource("/api/weigh-ins/" + json(saved).get("id").asLong(), weightKg);
    }

    @Override
    protected ResponseEntity<String> update(ApiClient user, String path) {
        return user.put(path, Map.of("weightKg", 60.0));
    }

    @Override
    protected String listPath() {
        return "/api/weigh-ins";
    }
}
