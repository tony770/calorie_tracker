package com.calorietracker.profile;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

/** A user's units, height, time zone, and protein target. Its existence means the user has onboarded. */
@Entity
@Table(name = "profiles")
class Profile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "display_units", nullable = false)
    private String displayUnits;

    @Column(name = "height_cm", nullable = false)
    private BigDecimal heightCm;

    @Column(name = "time_zone", nullable = false)
    private String timeZone;

    @Column(name = "protein_target_g")
    private Integer proteinTargetG;

    protected Profile() {}

    Profile(long userId, String displayUnits, BigDecimal heightCm, String timeZone, Integer proteinTargetG) {
        this.userId = userId;
        this.displayUnits = displayUnits;
        this.heightCm = heightCm;
        this.timeZone = timeZone;
        this.proteinTargetG = proteinTargetG;
    }

    /** Replaces every field; a null protein target clears it. */
    void edit(String displayUnits, BigDecimal heightCm, String timeZone, Integer proteinTargetG) {
        this.displayUnits = displayUnits;
        this.heightCm = heightCm;
        this.timeZone = timeZone;
        this.proteinTargetG = proteinTargetG;
    }

    long userId() {
        return userId;
    }

    String displayUnits() {
        return displayUnits;
    }

    BigDecimal heightCm() {
        return heightCm;
    }

    String timeZone() {
        return timeZone;
    }

    Integer proteinTargetG() {
        return proteinTargetG;
    }
}
