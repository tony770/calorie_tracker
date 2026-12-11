package com.calorietracker.profile;

import java.time.LocalDate;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What other modules may ask the Profile module. */
@Service
public class Profiles {

    /** What a user aims for on one day: the calorie goal in effect then, and the protein target, if set. */
    public record Targets(int calorieGoal, Integer proteinTargetG) {}

    private final ProfileRepository repository;
    private final CalorieGoals calorieGoals;

    Profiles(ProfileRepository repository, CalorieGoals calorieGoals) {
        this.repository = repository;
        this.calorieGoals = calorieGoals;
    }

    /** Whether the user has completed onboarding (has a profile). */
    @Transactional(readOnly = true)
    public boolean isOnboarded(long userId) {
        return repository.existsById(userId);
    }

    /**
     * The user's targets on this local date; empty before their first calorie goal. The goal is the one
     * in effect on that date (ADR-0010); the protein target has no history, so it is the current one.
     */
    @Transactional(readOnly = true)
    public Optional<Targets> targetsOn(long userId, LocalDate date) {
        return calorieGoals.on(userId, date).map(calorieGoal -> new Targets(
                calorieGoal, repository.findById(userId).map(Profile::proteinTargetG).orElse(null)));
    }
}
