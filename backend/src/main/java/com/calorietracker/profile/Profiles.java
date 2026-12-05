package com.calorietracker.profile;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What other modules may ask the Profile module. */
@Service
public class Profiles {

    private final ProfileRepository repository;

    Profiles(ProfileRepository repository) {
        this.repository = repository;
    }

    /** Whether the user has completed onboarding (has a profile). */
    @Transactional(readOnly = true)
    public boolean isOnboarded(long userId) {
        return repository.existsById(userId);
    }
}
