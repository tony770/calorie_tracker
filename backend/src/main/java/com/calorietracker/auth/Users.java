package com.calorietracker.auth;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Finds or creates the user behind a Google identity. Shared by Google sign-in and the test login. */
@Service
class Users {

    private final UserRepository repository;

    Users(UserRepository repository) {
        this.repository = repository;
    }

    /** The user for this Google account, created on first sign-in, with Google's latest email and name. */
    @Transactional
    SignedInUser findOrCreate(GoogleIdentity identity) {
        User user = repository.findByGoogleSubject(identity.subject())
                .orElseGet(() -> repository.save(new User(identity)));
        user.refresh(identity);
        return new SignedInUser(user.id());
    }
}
