package com.calorietracker.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A person who has signed in with Google. Their users.id scopes every row they own. */
@Entity
@Table(name = "users")
class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "google_subject", nullable = false, updatable = false)
    private String googleSubject;

    @Column(nullable = false)
    private String email;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    protected User() {}

    User(GoogleIdentity identity) {
        this.googleSubject = identity.subject();
        refresh(identity);
    }

    /** Google is the source of truth for email and name; take the latest on every sign-in. */
    void refresh(GoogleIdentity identity) {
        this.email = identity.email();
        this.displayName = identity.name();
    }

    long id() {
        return id;
    }

    String email() {
        return email;
    }

    String displayName() {
        return displayName;
    }
}
