package com.calorietracker.exercise;

import java.util.List;
import java.util.Optional;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/**
 * The exercise catalog: global exercises, seeded by migration and visible to everyone, plus each user's
 * own (owner_id set), visible only to them. Names are unique ignoring case among the global exercises
 * and within a user's own; an own exercise may not take a global exercise's name either (user story 47).
 */
@Service
public class Exercises {

    /** An exercise as a user sees it; {@code custom} is true for one of their own. */
    record Exercise(long id, String name, String type, Integer defaultRestSeconds, boolean custom) {}

    /** The fields a user sets on their own exercise. {@code name} is already normalized. */
    record Fields(String name, String type, Integer defaultRestSeconds) {}

    /** What became of a change to an exercise by id. */
    enum Outcome {
        DONE,
        /** No exercise with this id that the user can see: none at all, or another user's own. */
        NOT_FOUND,
        /** A global exercise, which no user may change. */
        GLOBAL,
        /** Another exercise the user can see already has this name, ignoring case. */
        NAME_TAKEN
    }

    private static final String COLUMNS = "id, name, type, default_rest_seconds, owner_id IS NOT NULL AS custom";

    private final JdbcClient db;

    Exercises(JdbcClient db) {
        this.db = db;
    }

    /** Every exercise the user can see, global and own, sorted by name ignoring case. */
    List<Exercise> list(long userId) {
        return db.sql("SELECT " + COLUMNS + """
                 FROM exercises
                WHERE owner_id IS NULL OR owner_id = :userId
                ORDER BY lower(name), id
                """)
                .param("userId", userId)
                .query(Exercise.class)
                .list();
    }

    /** A global exercise or one of the user's own; empty for another user's own, as for none at all. */
    Optional<Exercise> find(long userId, long id) {
        return db.sql("SELECT " + COLUMNS + " FROM exercises WHERE id = :id AND (owner_id IS NULL OR owner_id = :userId)")
                .param("id", id)
                .param("userId", userId)
                .query(Exercise.class)
                .optional();
    }

    /** Creates one of the user's own exercises; empty if an exercise they can see has its name. */
    Optional<Exercise> create(long userId, Fields fields) {
        if (globalHasName(fields.name())) {
            return Optional.empty();
        }
        // The partial unique index on (owner_id, lower(name)) refuses a name the user already has,
        // even from two requests at once; DO NOTHING turns that into no row instead of an error.
        return db.sql("""
                INSERT INTO exercises (owner_id, name, type, default_rest_seconds)
                VALUES (:userId, :name, :type, :defaultRestSeconds)
                ON CONFLICT DO NOTHING
                RETURNING\s""" + COLUMNS)
                .param("userId", userId)
                .param("name", fields.name())
                .param("type", fields.type())
                .param("defaultRestSeconds", fields.defaultRestSeconds())
                .query(Exercise.class)
                .optional();
    }

    /** Changes one of the user's own exercises. */
    Outcome update(long userId, long id, Fields fields) {
        Outcome owned = owned(userId, id);
        if (owned != Outcome.DONE) {
            return owned;
        }
        if (globalHasName(fields.name())) {
            return Outcome.NAME_TAKEN;
        }
        try {
            db.sql("""
                    UPDATE exercises SET name = :name, type = :type, default_rest_seconds = :defaultRestSeconds
                    WHERE id = :id AND owner_id = :userId
                    """)
                    .param("name", fields.name())
                    .param("type", fields.type())
                    .param("defaultRestSeconds", fields.defaultRestSeconds())
                    .param("id", id)
                    .param("userId", userId)
                    .update();
            return Outcome.DONE;
        } catch (DuplicateKeyException nameTakenByAnotherOwnExercise) {
            return Outcome.NAME_TAKEN;
        }
    }

    /** Deletes one of the user's own exercises. Ticket 10 decides what happens once sets refer to it. */
    Outcome delete(long userId, long id) {
        Outcome owned = owned(userId, id);
        if (owned != Outcome.DONE) {
            return owned;
        }
        db.sql("DELETE FROM exercises WHERE id = :id AND owner_id = :userId")
                .param("id", id)
                .param("userId", userId)
                .update();
        return Outcome.DONE;
    }

    /** DONE if the exercise is the user's own, else why they may not change it. */
    private Outcome owned(long userId, long id) {
        return find(userId, id)
                .map(exercise -> exercise.custom() ? Outcome.DONE : Outcome.GLOBAL)
                .orElse(Outcome.NOT_FOUND);
    }

    /** Global exercises change only by migration, so this check can't race with another request. */
    private boolean globalHasName(String name) {
        return db.sql("SELECT EXISTS (SELECT 1 FROM exercises WHERE owner_id IS NULL AND lower(name) = lower(:name))")
                .param("name", name)
                .query(Boolean.class)
                .single();
    }
}
