package com.calorietracker.dashboard;

import com.calorietracker.auth.SignedInUser;
import com.calorietracker.profile.Profiles;
import io.swagger.v3.oas.annotations.Operation;
import java.time.LocalDate;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * The home dashboard read model: one endpoint for one local date (spec: Dashboard read model).
 *
 * <ul>
 *   <li>{@code GET /api/dashboard?localDate=2026-12-10} returns
 *       {@code localDate, calorieGoal, eaten, burned, remaining, proteinG, proteinTargetG}.
 *   <li>Get the goal and protein target from {@link Profiles#targetsOn}: empty means 404.
 *   <li>Nothing can be eaten or burned yet, so eaten, burned and proteinG are 0 for now.
 *   <li>{@code remaining = goal − eaten + burned} (ADR-0005).
 * </ul>
 */
@RestController
@RequestMapping("/api/dashboard")
class DashboardController {

    record DashboardResponse(LocalDate localDate, int calorieGoal, int eaten, int burned, int remaining, int proteinG,
            Integer proteinTargetG) {}

    private final Profiles profiles;

    DashboardController(Profiles profiles) {
        this.profiles = profiles;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "The home dashboard for a local date; 404 before the user's first goal")
    DashboardResponse getDashboard(@AuthenticationPrincipal SignedInUser user, @RequestParam LocalDate localDate) {
        return dashboardOn(user.userId(), localDate);
    }

    private DashboardResponse dashboardOn(long userId, LocalDate date) {
        var targets = profiles.targetsOn(userId, date)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        int eaten = 0;    // ticket 18: sum of the day's food logs
        int burned = 0;   // tickets 13, 17: the day's activity burn
        int proteinG = 0; // ticket 18
        int remaining = targets.calorieGoal() - eaten + burned;
        return new DashboardResponse(date, targets.calorieGoal(), eaten, burned, remaining,
                proteinG, targets.proteinTargetG());
    }
}
