package com.calorietracker.profile;

import java.time.LocalDate;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Calorie goal history (ADR-0010): each goal applies from its {@code effective_from} date until the next
 * one, so setting a new goal never changes the goal of an earlier day.
 */
@Repository
class CalorieGoals {

    private final JdbcClient db;

    CalorieGoals(JdbcClient db) {
        this.db = db;
    }

    /** Sets the goal from this local date on. Setting it again on the same date replaces that day's value. */
    void set(long userId, LocalDate effectiveFrom, int calorieGoal) {
        db.sql("""
                INSERT INTO calorie_goals (user_id, effective_from, calorie_goal)
                VALUES (:userId, :effectiveFrom, :calorieGoal)
                ON CONFLICT (user_id, effective_from) DO UPDATE SET calorie_goal = EXCLUDED.calorie_goal
                """)
                .param("userId", userId)
                .param("effectiveFrom", effectiveFrom)
                .param("calorieGoal", calorieGoal)
                .update();
    }

    /** The most recently set goal, i.e. the one that applies from now on. */
    Optional<Integer> latest(long userId) {
        return db.sql("""
                SELECT calorie_goal FROM calorie_goals
                WHERE user_id = :userId
                ORDER BY effective_from DESC
                LIMIT 1
                """)
                .param("userId", userId)
                .query(Integer.class)
                .optional();
    }

    /** The goal in effect on this local date: the latest one set on or before it (ADR-0010). */
    Optional<Integer> on(long userId, LocalDate date) {
        return db.sql("""
                SELECT calorie_goal FROM calorie_goals
                WHERE user_id = :userId AND effective_from <= :date
                ORDER BY effective_from DESC
                LIMIT 1
                """)
                .param("userId", userId)
                .param("date", date)
                .query(Integer.class)
                .optional();
    }
}
