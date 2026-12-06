package com.calorietracker.profile;

import com.calorietracker.auth.SignedInUser;
import io.swagger.v3.oas.annotations.Operation;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/profile")
class ProfileController {

    /** Metric, as stored (ADR-0009); {@code calorieGoal} is the latest goal set. */
    record ProfileResponse(
            String displayUnits, BigDecimal heightCm, String timeZone, int calorieGoal, Integer proteinTargetG) {}

    /**
     * The Profile tab's form, in metric (ADR-0009). {@code localDate} is the client's today: a changed
     * calorie goal applies from that date on (ADR-0010).
     */
    record ProfileEdit(
            String displayUnits,
            BigDecimal heightCm,
            String timeZone,
            Integer calorieGoal,
            Integer proteinTargetG,
            LocalDate localDate) {

        void validate() {
            ProfileRules.displayUnits(displayUnits);
            ProfileRules.timeZone(timeZone);
            ProfileRules.heightCm(heightCm);
            ProfileRules.calorieGoal(calorieGoal);
            ProfileRules.proteinTargetG(proteinTargetG);
            ProfileRules.require(localDate != null, "localDate is required");
        }
    }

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
        return view(ownProfile(user));
    }

    @PutMapping
    @Transactional
    @Operation(summary = "Edit the signed-in user's profile; 404 until they have onboarded")
    ProfileResponse edit(@AuthenticationPrincipal SignedInUser user, @RequestBody ProfileEdit form) {
        form.validate();
        Profile profile = ownProfile(user);
        profile.edit(form.displayUnits(), form.heightCm(), form.timeZone(), form.proteinTargetG());
        // A new history row, effective from the client's today, only when it changes that day's goal (ADR-0010).
        if (!calorieGoals.on(user.userId(), form.localDate()).equals(Optional.of(form.calorieGoal()))) {
            calorieGoals.set(user.userId(), form.localDate(), form.calorieGoal());
        }
        return view(profile);
    }

    private Profile ownProfile(SignedInUser user) {
        return profiles.findById(user.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private ProfileResponse view(Profile profile) {
        int calorieGoal = calorieGoals.latest(profile.userId()).orElseThrow();
        return new ProfileResponse(
                profile.displayUnits(), profile.heightCm(), profile.timeZone(), calorieGoal, profile.proteinTargetG());
    }
}
