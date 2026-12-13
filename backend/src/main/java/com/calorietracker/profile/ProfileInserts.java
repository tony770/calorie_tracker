package com.calorietracker.profile;

import java.math.BigDecimal;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Creates a profile with one plain insert. Not {@code ProfileRepository.save()}: a profile's id is the
 * user id, set by hand, so {@code save()} merges, and a merge that finds a row updates it instead of
 * failing (ticket 27).
 */
@Repository
class ProfileInserts {

    private final JdbcClient db;

    ProfileInserts(JdbcClient db) {
        this.db = db;
    }

    /**
     * Inserts the user's profile unless they already have one. Returns whether it inserted. A submit racing
     * another waits for it to commit, then inserts nothing, so exactly one of them gets {@code true}.
     */
    boolean insertIfAbsent(
            long userId, String displayUnits, BigDecimal heightCm, String timeZone, Integer proteinTargetG) {
        int inserted = db.sql("""
                INSERT INTO profiles (user_id, display_units, height_cm, time_zone, protein_target_g)
                VALUES (:userId, :displayUnits, :heightCm, :timeZone, :proteinTargetG)
                ON CONFLICT (user_id) DO NOTHING
                """)
                .param("userId", userId)
                .param("displayUnits", displayUnits)
                .param("heightCm", heightCm)
                .param("timeZone", timeZone)
                .param("proteinTargetG", proteinTargetG)
                .update();
        return inserted == 1;
    }
}
