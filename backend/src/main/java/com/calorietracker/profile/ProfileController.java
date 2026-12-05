package com.calorietracker.profile;

import com.calorietracker.auth.SignedInUser;
import io.swagger.v3.oas.annotations.Operation;
import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/profile")
class ProfileController {

    /** Metric, as stored (ADR-0009); {@code calorieGoal} is the latest goal set. */
    record ProfileResponse(
            String displayUnits, BigDecimal heightCm, String timeZone, int calorieGoal, Integer proteinTargetG) {}

    private final ProfileRepository profiles;
    private final CalorieGoals calorieGoals;

    ProfileController(ProfileRepository profiles, CalorieGoals calorieGoals) {
        this.profiles = profiles;
        this.calorieGoals = calorieGoals;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "The signed-in user's profile; 404 until they have onboarded")
    ProfileResponse get(@AuthenticationPrincipal SignedInUser user) {
        Profile profile = profiles.findById(user.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        int calorieGoal = calorieGoals.latest(user.userId()).orElseThrow();
        return new ProfileResponse(
                profile.displayUnits(), profile.heightCm(), profile.timeZone(), calorieGoal, profile.proteinTargetG());
    }
}
