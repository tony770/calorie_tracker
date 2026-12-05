package com.calorietracker.profile;

import com.calorietracker.auth.SignedInUser;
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

@RestController
@RequestMapping("/api/calorie-goal")
class CalorieGoalsController {

    record CalorieGoalResponse(LocalDate localDate, int calorieGoal) {}

    private final CalorieGoals calorieGoals;

    CalorieGoalsController(CalorieGoals calorieGoals) {
        this.calorieGoals = calorieGoals;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "Get the calorie goal for a specific date")
    CalorieGoalResponse getGoalAtDate(@AuthenticationPrincipal SignedInUser user, @RequestParam LocalDate date) {
        return goalAtDate(user.userId(), date);
    }

    private CalorieGoalResponse goalAtDate(long userId, LocalDate date) {
        int calorieGoal = calorieGoals.on(userId, date)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return new CalorieGoalResponse(date, calorieGoal);
    }
}
