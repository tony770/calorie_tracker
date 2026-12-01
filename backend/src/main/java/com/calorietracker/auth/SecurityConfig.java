package com.calorietracker.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.function.Supplier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;
import org.springframework.security.web.csrf.XorCsrfTokenRequestAttributeHandler;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.util.StringUtils;

/**
 * Google sign-in is the only login (ADR-0003); the session lives in Postgres and travels in an
 * HttpOnly cookie (ADR-0002). Everything under /api needs a session except the health check;
 * the Angular shell and the sign-in redirect are public.
 */
@Configuration
@EnableWebSecurity
class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            GoogleSignIn googleSignIn,
            SecurityContextRepository securityContextRepository,
            Environment environment)
            throws Exception {
        // The test login is opened up only where its endpoint exists (test profile).
        boolean testLogin = environment.matchesProfiles(TestLoginController.PROFILE);
        if (testLogin) {
            http.authorizeHttpRequests(requests -> requests.requestMatchers(TestLoginController.PATH).permitAll())
                    // Tests sign in with one call, before they have a CSRF token.
                    .csrf(csrf -> csrf.ignoringRequestMatchers(TestLoginController.PATH));
        }
        return http
                .authorizeHttpRequests(requests -> requests
                        // The health check works without a session.
                        .requestMatchers("/api/status").permitAll()
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                // An API call without a session gets 401 (the client shows the sign-in screen),
                // never a redirect to Google.
                .exceptionHandling(errors -> errors.defaultAuthenticationEntryPointFor(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED), PathPatternRequestMatcher.withDefaults().matcher("/api/**")))
                .oauth2Login(login -> login
                        // The Angular app is the sign-in page; this also turns off Spring's generated one.
                        .loginPage("/")
                        .userInfoEndpoint(userInfo -> userInfo.oidcUserService(googleSignIn))
                        .successHandler(keepOnlySignedInUser(securityContextRepository))
                        .failureUrl("/?sign-in-failed"))
                .logout(logout -> logout
                        .logoutRequestMatcher(PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/logout"))
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT))
                        .deleteCookies("SESSION"))
                .csrf(csrf -> csrf
                        // Angular's HttpClient reads XSRF-TOKEN and echoes it as X-XSRF-TOKEN.
                        .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))
                .build();
    }

    /**
     * After Google sign-in, keep only {@link SignedInUser} in the session instead of Google's user and
     * ID token: less to store, and nothing a Spring Security upgrade could make unreadable for every
     * signed-in user. Then go to the app.
     */
    private static AuthenticationSuccessHandler keepOnlySignedInUser(SecurityContextRepository repository) {
        SimpleUrlAuthenticationSuccessHandler toTheApp = new SimpleUrlAuthenticationSuccessHandler("/");
        toTheApp.setAlwaysUseDefaultTargetUrl(true);
        return (request, response, authentication) -> {
            SignedInUser user = ((GoogleUser) authentication.getPrincipal()).signedIn();
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(user.toAuthentication());
            SecurityContextHolder.setContext(context);
            repository.saveContext(context, request, response);
            toTheApp.onAuthenticationSuccess(request, response, context.getAuthentication());
        };
    }

    /** Where a signed-in session's security context is kept: the (Spring Session JDBC) HTTP session. */
    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    /**
     * CSRF for a single-page app, as in the Spring Security reference: accept the raw token from the
     * X-XSRF-TOKEN header (what Angular sends), keep BREACH protection for tokens rendered elsewhere,
     * and load the token on every request so the XSRF-TOKEN cookie is always set.
     */
    static final class SpaCsrfTokenRequestHandler implements CsrfTokenRequestHandler {
        private final CsrfTokenRequestHandler plain = new CsrfTokenRequestAttributeHandler();
        private final CsrfTokenRequestHandler xor = new XorCsrfTokenRequestAttributeHandler();

        @Override
        public void handle(HttpServletRequest request, HttpServletResponse response, Supplier<CsrfToken> csrfToken) {
            xor.handle(request, response, csrfToken);
            csrfToken.get();
        }

        @Override
        public String resolveCsrfTokenValue(HttpServletRequest request, CsrfToken csrfToken) {
            String header = request.getHeader(csrfToken.getHeaderName());
            return (StringUtils.hasText(header) ? plain : xor).resolveCsrfTokenValue(request, csrfToken);
        }
    }
}
