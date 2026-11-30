package com.calorietracker.status;

import io.swagger.v3.oas.annotations.Operation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/status")
class StatusController {

    record StatusResponse(String message) {}

    private final AppStatusRepository statuses;

    StatusController(AppStatusRepository statuses) {
        this.statuses = statuses;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "Health message read from the database")
    StatusResponse status() {
        AppStatus status = statuses.findById(AppStatus.ONLY_ROW_ID)
                .orElseThrow(() -> new IllegalStateException("app_status row missing; check migrations"));
        return new StatusResponse(status.message());
    }
}
