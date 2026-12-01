package com.calorietracker.auth;

import java.io.Serial;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/**
 * Google's view of the user during the sign-in callback, plus our user id. Short-lived: once sign-in
 * succeeds, SecurityConfig swaps it for a {@link SignedInUser} before the session is kept.
 */
final class GoogleUser extends DefaultOidcUser {

    @Serial
    private static final long serialVersionUID = 1L;

    private final SignedInUser signedIn;

    GoogleUser(OidcUser google, SignedInUser signedIn) {
        super(google.getAuthorities(), google.getIdToken(), google.getUserInfo());
        this.signedIn = signedIn;
    }

    SignedInUser signedIn() {
        return signedIn;
    }
}
