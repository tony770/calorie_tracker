package com.calorietracker.weight;

import com.calorietracker.domain.math.StoredKg;
import com.calorietracker.domain.math.TrendWeight;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/** Body-weight readings, one per local date (ADR-0008), stored in kg (ADR-0009). */
@Service
public class WeighIns {

    /** A weigh-in as its owner sees it. */
    record WeighIn(long id, LocalDate localDate, BigDecimal weightKg) {}

    /** A weigh-in with the trend weight as of its date (ADR-0006). */
    record TrendPoint(long id, LocalDate localDate, BigDecimal weightKg, BigDecimal trendKg) {}

    /**
     * The trend of every weigh-in, oldest first, and how far it moved over the 7 and 30 days up to a
     * local date (null where there is no weigh-in that far back).
     */
    record Trend(List<TrendPoint> points, BigDecimal change7Kg, BigDecimal change30Kg) {}

    /** A saved weigh-in, and the weight it replaced on that local date (null if the date had none). */
    public record Saved(long id, LocalDate localDate, BigDecimal weightKg, BigDecimal replacedWeightKg) {}

    private final JdbcClient db;

    WeighIns(JdbcClient db) {
        this.db = db;
    }

    /**
     * Records a weigh-in on the client's local date. A weigh-in already on that date is replaced in place
     * (same id) and its weight reported, so the client can say so and offer to put it back (user story 39).
     */
    public Saved record(long userId, LocalDate localDate, OffsetDateTime loggedAt, BigDecimal weightKg) {
        // One statement: "previous" sees the table as it was before the upsert ran.
        return db.sql("""
                WITH previous AS (
                    SELECT weight_kg FROM weigh_ins WHERE user_id = :userId AND local_date = :localDate
                ), saved AS (
                    INSERT INTO weigh_ins (user_id, local_date, logged_at, weight_kg)
                    VALUES (:userId, :localDate, :loggedAt, :weightKg)
                    ON CONFLICT (user_id, local_date)
                        DO UPDATE SET logged_at = EXCLUDED.logged_at, weight_kg = EXCLUDED.weight_kg
                    RETURNING id, local_date, weight_kg
                )
                SELECT saved.id, saved.local_date, saved.weight_kg,
                       (SELECT weight_kg FROM previous) AS replaced_weight_kg
                FROM saved
                """)
                .param("userId", userId)
                .param("localDate", localDate)
                .param("loggedAt", loggedAt)
                .param("weightKg", StoredKg.of(weightKg))
                .query(Saved.class)
                .single();
    }

    /** The user's weigh-in with this id; empty if there is none or another user owns it. */
    Optional<WeighIn> find(long userId, long id) {
        return db.sql("SELECT id, local_date, weight_kg FROM weigh_ins WHERE id = :id AND user_id = :userId")
                .param("id", id)
                .param("userId", userId)
                .query(WeighIn.class)
                .optional();
    }

    /** Changes the weight of the user's weigh-in; false if there is none or another user owns it. */
    boolean changeWeight(long userId, long id, BigDecimal weightKg) {
        return db.sql("UPDATE weigh_ins SET weight_kg = :weightKg WHERE id = :id AND user_id = :userId")
                .param("weightKg", StoredKg.of(weightKg))
                .param("id", id)
                .param("userId", userId)
                .update() == 1;
    }

    /** Deletes the user's weigh-in; false if there is none or another user owns it. */
    boolean delete(long userId, long id) {
        return db.sql("DELETE FROM weigh_ins WHERE id = :id AND user_id = :userId")
                .param("id", id)
                .param("userId", userId)
                .update() == 1;
    }

    /** The user's trend as of their local date {@code asOf}, derived from their weigh-ins on each read. */
    Trend trend(long userId, LocalDate asOf) {
        List<WeighIn> weighIns = list(userId).reversed();
        List<TrendWeight.Point> trend = TrendWeight.of(weighIns.stream()
                .map(weighIn -> new TrendWeight.Reading(weighIn.localDate(), weighIn.weightKg()))
                .toList());
        List<TrendPoint> points = new ArrayList<>();
        for (int i = 0; i < weighIns.size(); i++) {
            WeighIn weighIn = weighIns.get(i);
            points.add(new TrendPoint(weighIn.id(), weighIn.localDate(), weighIn.weightKg(), trend.get(i).trendKg()));
        }
        return new Trend(points,
                TrendWeight.change(trend, asOf, 7).orElse(null),
                TrendWeight.change(trend, asOf, 30).orElse(null));
    }

    /** The user's weigh-ins, newest first. */
    List<WeighIn> list(long userId) {
        return db.sql("""
                SELECT id, local_date, weight_kg FROM weigh_ins
                WHERE user_id = :userId
                ORDER BY local_date DESC
                """)
                .param("userId", userId)
                .query(WeighIn.class)
                .list();
    }
}
