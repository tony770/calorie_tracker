package com.calorietracker.weight;

import com.calorietracker.auth.SignedInUser;
import com.calorietracker.weight.WeighIns.Saved;
import com.calorietracker.weight.WeighIns.WeighIn;
import io.swagger.v3.oas.annotations.Operation;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/weigh-ins")
class WeighInController {

    /**
     * A weigh-in in kg (ADR-0009) on the client's local date, which may be a past date (ADR-0008). The
     * server can't tell the client's today, so it doesn't reject future dates; the client offers none.
     */
    record WeighInRequest(LocalDate localDate, OffsetDateTime loggedAt, BigDecimal weightKg) {

        void validate() {
            WeighInRules.weightKg(weightKg);
            WeighInRules.require(localDate != null, "localDate is required");
            WeighInRules.require(loggedAt != null, "loggedAt is required");
        }
    }

    private final WeighIns weighIns;

    WeighInController(WeighIns weighIns) {
        this.weighIns = weighIns;
    }

    @GetMapping
    @Operation(summary = "The signed-in user's weigh-ins in kg, newest first")
    List<WeighIn> list(@AuthenticationPrincipal SignedInUser user) {
        return weighIns.list(user.userId());
    }

    @PostMapping
    @Operation(summary = "Weigh in on a local date; replaces that date's weigh-in and reports its weight in replacedWeightKg")
    Saved save(@AuthenticationPrincipal SignedInUser user, @RequestBody WeighInRequest request) {
        request.validate();
        return weighIns.record(user.userId(), request.localDate(), request.loggedAt(), request.weightKg());
    }
}
