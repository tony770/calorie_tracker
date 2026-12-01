package com.calorietracker.ownership;

import com.calorietracker.auth.SignedInUser;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Test-only user-owned resource that shows the ownership rule real resources follow: every lookup is by
 * (id, signed-in user), so another user's id is simply not found. Exists only to prove
 * {@link com.calorietracker.CrossUserIsolationContract} until real resources (weigh-ins, ...) arrive.
 */
@RestController
@Profile(OwnedNotesFixture.PROFILE)
@RequestMapping("/api/test-fixtures/notes")
class OwnedNotesFixture {

    static final String PROFILE = "ownership-fixture";

    record Note(long id, long userId, String text) {}

    record NoteBody(String text) {}

    record NoteResponse(long id, String text) {
        static NoteResponse of(Note note) {
            return new NoteResponse(note.id(), note.text());
        }
    }

    private final Map<Long, Note> notes = new ConcurrentHashMap<>();
    private final AtomicLong ids = new AtomicLong();

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    NoteResponse create(@AuthenticationPrincipal SignedInUser user, @RequestBody NoteBody body) {
        Note note = new Note(ids.incrementAndGet(), user.userId(), body.text());
        notes.put(note.id(), note);
        return NoteResponse.of(note);
    }

    @GetMapping
    List<NoteResponse> list(@AuthenticationPrincipal SignedInUser user) {
        return notes.values().stream()
                .filter(note -> note.userId() == user.userId())
                .map(NoteResponse::of)
                .toList();
    }

    @GetMapping("/{id}")
    NoteResponse get(@AuthenticationPrincipal SignedInUser user, @PathVariable long id) {
        return NoteResponse.of(owned(user, id));
    }

    @PutMapping("/{id}")
    NoteResponse update(@AuthenticationPrincipal SignedInUser user, @PathVariable long id, @RequestBody NoteBody body) {
        Note updated = new Note(owned(user, id).id(), user.userId(), body.text());
        notes.put(id, updated);
        return NoteResponse.of(updated);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal SignedInUser user, @PathVariable long id) {
        notes.remove(owned(user, id).id());
    }

    private Note owned(SignedInUser user, long id) {
        Note note = notes.get(id);
        if (note == null || note.userId() != user.userId()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return note;
    }
}
