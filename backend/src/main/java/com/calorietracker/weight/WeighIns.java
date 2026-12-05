package com.calorietracker.weight;

import com.calorietracker.domain.math.StoredKg;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/** Body-weight readings, one per local date (ADR-0008), stored in kg (ADR-0009). */
@Service
public class WeighIns {

    /** A weigh-in as its owner sees it. */
    record WeighIn(LocalDate localDate, BigDecimal weightKg) {}

    private final JdbcClient db;

    WeighIns(JdbcClient db) {
        this.db = db;
    }

    /** Records a weigh-in on the client's local date. Replacing a same-day weigh-in arrives in ticket 07. */
    public void record(long userId, LocalDate localDate, OffsetDateTime loggedAt, BigDecimal weightKg) {
        db.sql("""
                INSERT INTO weigh_ins (user_id, local_date, logged_at, weight_kg)
                VALUES (:userId, :localDate, :loggedAt, :weightKg)
                """)
                .param("userId", userId)
                .param("localDate", localDate)
                .param("loggedAt", loggedAt)
                .param("weightKg", StoredKg.of(weightKg))
                .update();
    }

    /** The user's weigh-ins, newest first. */
    List<WeighIn> list(long userId) {
        return db.sql("""
                SELECT local_date, weight_kg FROM weigh_ins
                WHERE user_id = :userId
                ORDER BY local_date DESC
                """)
                .param("userId", userId)
                .query(WeighIn.class)
                .list();
    }
}
