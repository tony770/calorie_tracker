package com.calorietracker.status;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "app_status")
class AppStatus {

    static final short CURRENT = 1;

    @Id
    private Short id;

    private String message;

    protected AppStatus() {}

    String message() {
        return message;
    }
}
