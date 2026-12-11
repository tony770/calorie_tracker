package com.calorietracker.weight;

import com.calorietracker.auth.SignedInUser;
import com.calorietracker.weight.WeighIns.Saved;
import com.calorietracker.weight.WeighIns.WeighIn;
import io.swagger.v3.oas.annotations.Operation;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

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

    /** A new weight for an existing weigh-in, in kg. Its local date stays. */
    record WeightChange(BigDecimal weightKg) {

        void validate() {
            WeighInRules.weightKg(weightKg);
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

    // By id: another user's weigh-in is "not found", never "forbidden" (user story 12). Undo uses these:
    // DELETE takes back a new weigh-in, PUT puts back the weight a same-day weigh-in replaced.

    @GetMapping("/{id}")
    @Operation(summary = "One of the signed-in user's weigh-ins; 404 if they have none with this id")
    WeighIn get(@AuthenticationPrincipal SignedInUser user, @PathVariable long id) {
        return weighIns.find(user.userId(), id).orElseThrow(WeighInController::notFound);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Change a weigh-in's weight; 404 if the signed-in user has none with this id")
    WeighIn changeWeight(@AuthenticationPrincipal SignedInUser user, @PathVariable long id, @RequestBody WeightChange change) {
        change.validate();
        if (!weighIns.changeWeight(user.userId(), id, change.weightKg())) {
            throw notFound();
        }
        return weighIns.find(user.userId(), id).orElseThrow();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a weigh-in; 404 if the signed-in user has none with this id")
    void delete(@AuthenticationPrincipal SignedInUser user, @PathVariable long id) {
        if (!weighIns.delete(user.userId(), id)) {
            throw notFound();
        }
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
