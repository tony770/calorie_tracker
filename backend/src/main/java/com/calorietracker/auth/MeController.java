package com.calorietracker.auth;

import com.calorietracker.profile.Profiles;
import io.swagger.v3.oas.annotations.Operation;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/me")
class MeController {

    /** {@code onboarded} is false until the user completes onboarding; the app shows onboarding until then. */
    record MeResponse(String name, String email, boolean onboarded) {}

    private final UserRepository users;
    private final Profiles profiles;

    MeController(UserRepository users, Profiles profiles) {
        this.users = users;
        this.profiles = profiles;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "The signed-in user; 401 when there is no session")
    MeResponse me(@AuthenticationPrincipal SignedInUser signedIn) {
        User user = users.findById(signedIn.userId())
                // The session outlived its user (e.g. a deleted account): treat as signed out.
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return new MeResponse(user.displayName(), user.email(), profiles.isOnboarded(user.id()));
    }
}
