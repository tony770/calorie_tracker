package com.calorietracker.weight;

import com.calorietracker.auth.SignedInUser;
import com.calorietracker.weight.WeighIns.WeighIn;
import io.swagger.v3.oas.annotations.Operation;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/weigh-ins")
class WeighInController {

    private final WeighIns weighIns;

    WeighInController(WeighIns weighIns) {
        this.weighIns = weighIns;
    }

    @GetMapping
    @Operation(summary = "The signed-in user's weigh-ins in kg, newest first")
    List<WeighIn> list(@AuthenticationPrincipal SignedInUser user) {
        return weighIns.list(user.userId());
    }
}
