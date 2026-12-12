package com.calorietracker.weight;

import com.calorietracker.auth.SignedInUser;
import com.calorietracker.weight.WeighIns.Trend;
import io.swagger.v3.oas.annotations.Operation;
import java.time.LocalDate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * The weight trend, derived from the weigh-ins on every read and never stored (ADR-0006), so an edited
 * or deleted weigh-in changes it at once (user story 42). The client sends its local date (ADR-0008).
 */
@RestController
@RequestMapping("/api/weight-trend")
class WeightTrendController {

    private final WeighIns weighIns;

    WeightTrendController(WeighIns weighIns) {
        this.weighIns = weighIns;
    }

    @GetMapping
    @Operation(summary = "Each weigh-in with its trend weight in kg, oldest first, and the 7- and 30-day trend change")
    Trend trend(@AuthenticationPrincipal SignedInUser user, @RequestParam LocalDate localDate) {
        return weighIns.trend(user.userId(), localDate);
    }
}
