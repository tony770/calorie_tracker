package com.calorietracker.auth;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticatedPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/**
 * The principal of every signed-in session, however the user signed in. Controllers take it with
 * {@code @AuthenticationPrincipal SignedInUser user} and scope every read and write to
 * {@link #userId()}; a resource owned by anyone else is reported as not found.
 *
 * <p>Deliberately tiny: it is what gets serialized into the Postgres session, so it holds no Google
 * tokens and little that a library upgrade could make unreadable. Its name is the user id, so Spring
 * Session indexes sessions by user.
 */
public record SignedInUser(long userId) implements AuthenticatedPrincipal, Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @Override
    public String getName() {
        return Long.toString(userId);
    }

    /** The authentication a session holds for this user. */
    Authentication toAuthentication() {
        return UsernamePasswordAuthenticationToken.authenticated(
                this, null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
    }
}
