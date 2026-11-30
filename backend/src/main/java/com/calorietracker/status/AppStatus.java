package com.calorietracker.status;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "app_status")
class AppStatus {

    /** app_status holds exactly one row. */
    static final short ONLY_ROW_ID = 1;

    @Id
    private Short id;

    private String message;

    protected AppStatus() {}

    String message() {
        return message;
    }
}
