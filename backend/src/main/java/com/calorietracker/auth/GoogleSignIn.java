package com.calorietracker.auth;

import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

/** After Google vouches for someone, find or create their user and make it the session principal. */
@Component
class GoogleSignIn implements OAuth2UserService<OidcUserRequest, OidcUser> {

    private final OidcUserService google = new OidcUserService();
    private final Users users;

    GoogleSignIn(Users users) {
        this.users = users;
    }

    @Override
    public OidcUser loadUser(OidcUserRequest request) throws OAuth2AuthenticationException {
        OidcUser googleUser = google.loadUser(request);
        String name = googleUser.getFullName() != null ? googleUser.getFullName() : googleUser.getEmail();
        SignedInUser user = users.findOrCreate(new GoogleIdentity(googleUser.getSubject(), googleUser.getEmail(), name));
        return new GoogleUser(googleUser, user);
    }
}
