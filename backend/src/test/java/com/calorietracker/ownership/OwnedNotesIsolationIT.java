package com.calorietracker.ownership;

import static org.assertj.core.api.Assertions.assertThat;

import com.calorietracker.ApiClient;
import com.calorietracker.CrossUserIsolationContract;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

/**
 * Proves the cross-user isolation contract against a test-only owned resource. This is also the template
 * for real resources: copy it as {@code <Resource>IsolationIT} and fill in the three methods.
 */
@ActiveProfiles(OwnedNotesFixture.PROFILE)
class OwnedNotesIsolationIT extends CrossUserIsolationContract {

    private static final Pattern ID = Pattern.compile("\"id\":(\\d+)");

    @Override
    protected OwnedResource create(ApiClient owner, String marker) {
        ResponseEntity<String> created = owner.post("/api/test-fixtures/notes", Map.of("text", marker));
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        Matcher id = ID.matcher(created.getBody());
        assertThat(id.find()).isTrue();
        return new OwnedResource("/api/test-fixtures/notes/" + id.group(1), marker);
    }

    @Override
    protected ResponseEntity<String> update(ApiClient user, String path) {
        return user.put(path, Map.of("text", "changed"));
    }

    @Override
    protected String listPath() {
        return "/api/test-fixtures/notes";
    }
}
