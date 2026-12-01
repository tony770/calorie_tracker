package com.calorietracker.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Test-only login: stands in for Google in automated tests (Seam 1 and Playwright).
 * Signs in as the user with the given Google subject, creating it on first use, exactly as a
 * Google sign-in would. The bean exists only in the "test" profile, and ProdStartupChecks
 * refuses to start the app with that profile in any deployment.
 */
@RestController
@Profile(TestLoginController.PROFILE)
class TestLoginController {

    static final String PROFILE = "test";
    static final String PATH = "/api/test-login";

    record TestLoginRequest(String subject, String email, String name) {}

    private final Users users;
    private final SecurityContextRepository securityContextRepository;

    TestLoginController(Users users, SecurityContextRepository securityContextRepository) {
        this.users = users;
        this.securityContextRepository = securityContextRepository;
    }

    @PostMapping(PATH)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void signIn(@RequestBody TestLoginRequest login, HttpServletRequest request, HttpServletResponse response) {
        SignedInUser user = users.findOrCreate(new GoogleIdentity(login.subject(), login.email(), login.name()));

        // New session id on sign-in, as Spring does for real logins (session fixation).
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(user.toAuthentication());
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
    }
}
