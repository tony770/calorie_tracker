package com.calorietracker.profile;

import com.calorietracker.auth.SignedInUser;
import com.calorietracker.weight.WeighIns;
import io.swagger.v3.oas.annotations.Operation;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class OnboardingController {

    /**
     * The onboarding screen, already converted to metric by the client (ADR-0009). {@code localDate} and
     * {@code loggedAt} are the device's, for the first weigh-in and the first goal (ADR-0008).
     */
    record OnboardingRequest(
            String displayUnits,
            BigDecimal weightKg,
            BigDecimal heightCm,
            Integer calorieGoal,
            Integer proteinTargetG,
            String timeZone,
            LocalDate localDate,
            OffsetDateTime loggedAt) {

        void validate() {
            ProfileRules.displayUnits(displayUnits);
            ProfileRules.timeZone(timeZone);
            ProfileRules.heightCm(heightCm);
            ProfileRules.calorieGoal(calorieGoal);
            ProfileRules.proteinTargetG(proteinTargetG);
            ProfileRules.require(
                    weightKg != null && weightKg.signum() > 0 && weightKg.compareTo(new BigDecimal("1000")) < 0,
                    "weightKg must be between 0 and 1000");
            ProfileRules.require(localDate != null, "localDate is required");
            ProfileRules.require(loggedAt != null, "loggedAt is required");
        }
    }

    private final ProfileRepository profiles;
    private final CalorieGoals calorieGoals;
    private final WeighIns weighIns;

    OnboardingController(ProfileRepository profiles, CalorieGoals calorieGoals, WeighIns weighIns) {
        this.profiles = profiles;
        this.calorieGoals = calorieGoals;
        this.weighIns = weighIns;
    }

    @PostMapping("/api/onboarding")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Create the signed-in user's profile, first calorie goal, and first weigh-in; 409 if already onboarded")
    void onboard(@AuthenticationPrincipal SignedInUser user, @RequestBody OnboardingRequest form) {
        form.validate();
        if (profiles.existsById(user.userId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already onboarded");
        }
        try {
            // Flushed now, so a submit racing this one fails on the profiles primary key before writing anything else.
            profiles.saveAndFlush(new Profile(
                    user.userId(), form.displayUnits(), form.heightCm(), form.timeZone(), form.proteinTargetG()));
        } catch (DataIntegrityViolationException alreadyOnboarded) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already onboarded");
        }
        calorieGoals.set(user.userId(), form.localDate(), form.calorieGoal());
        weighIns.record(user.userId(), form.localDate(), form.loggedAt(), form.weightKg());
    }
}
