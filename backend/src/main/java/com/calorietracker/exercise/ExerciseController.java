package com.calorietracker.exercise;

import com.calorietracker.auth.SignedInUser;
import com.calorietracker.exercise.Exercises.Exercise;
import com.calorietracker.exercise.Exercises.Fields;
import com.calorietracker.exercise.Exercises.Outcome;
import io.swagger.v3.oas.annotations.Operation;
import java.util.List;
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

@RestController
@RequestMapping("/api/exercises")
class ExerciseController {

    /** An exercise as a user creates or edits it. A missing defaultRestSeconds means the app's default. */
    record ExerciseRequest(String name, String type, Integer defaultRestSeconds) {

        void validate() {
            ExerciseRules.name(name);
            ExerciseRules.type(type);
            ExerciseRules.defaultRestSeconds(defaultRestSeconds);
        }

        Fields fields() {
            return new Fields(ExerciseRules.normalizedName(name), type, defaultRestSeconds);
        }
    }

    private final Exercises exercises;

    ExerciseController(Exercises exercises) {
        this.exercises = exercises;
    }

    @GetMapping
    @Operation(summary = "Every exercise the signed-in user can pick: the global catalog and their own, by name")
    List<Exercise> list(@AuthenticationPrincipal SignedInUser user) {
        return exercises.list(user.userId());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create an exercise of the signed-in user's own; 409 if one they can see has this name, ignoring case")
    Exercise create(@AuthenticationPrincipal SignedInUser user, @RequestBody ExerciseRequest request) {
        request.validate();
        return exercises.create(user.userId(), request.fields()).orElseThrow(ExerciseController::nameTaken);
    }

    // By id: another user's own exercise is "not found", never "forbidden" (user story 12). A global
    // exercise is visible to everyone, so changing one is "forbidden": that tells no one anything new.

    @GetMapping("/{id}")
    @Operation(summary = "A global exercise or one of the signed-in user's own; 404 otherwise")
    Exercise get(@AuthenticationPrincipal SignedInUser user, @PathVariable long id) {
        return exercises.find(user.userId(), id).orElseThrow(() -> refused(Outcome.NOT_FOUND));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Change one of the signed-in user's own exercises; 403 for a global one, 409 if the name is taken")
    Exercise update(@AuthenticationPrincipal SignedInUser user, @PathVariable long id, @RequestBody ExerciseRequest request) {
        request.validate();
        Outcome outcome = exercises.update(user.userId(), id, request.fields());
        if (outcome != Outcome.DONE) {
            throw refused(outcome);
        }
        return exercises.find(user.userId(), id).orElseThrow();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete one of the signed-in user's own exercises; 403 for a global one")
    void delete(@AuthenticationPrincipal SignedInUser user, @PathVariable long id) {
        Outcome outcome = exercises.delete(user.userId(), id);
        if (outcome != Outcome.DONE) {
            throw refused(outcome);
        }
    }

    private static ResponseStatusException refused(Outcome outcome) {
        return switch (outcome) {
            case NOT_FOUND -> new ResponseStatusException(HttpStatus.NOT_FOUND);
            case GLOBAL -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Global exercises can't be changed");
            case NAME_TAKEN -> nameTaken();
            case DONE -> throw new IllegalArgumentException("Not a refusal: " + outcome);
        };
    }

    private static ResponseStatusException nameTaken() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "An exercise with this name already exists");
    }
}
