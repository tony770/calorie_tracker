package com.calorietracker.web;

import java.util.Map;
import org.springframework.boot.autoconfigure.web.servlet.error.ErrorViewResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.servlet.ModelAndView;

/**
 * The Angular router owns paths like /profile, which have no file on the server. When a browser opens
 * or reloads one, Spring finds nothing and renders a 404 error page; this serves the app instead, and
 * the app shows the right screen. Only browser page requests reach an error view (API clients asking for
 * JSON get JSON errors), and API paths and missing files (anything with an extension) stay 404s.
 */
@Configuration(proxyBeanMethods = false)
class AppRoutes {

    @Bean
    ErrorViewResolver serveTheAppForClientRoutes() {
        return (request, status, model) -> {
            String path = String.valueOf(model.get("path"));
            boolean clientRoute = status == HttpStatus.NOT_FOUND
                    && !path.startsWith("/api/")
                    && !path.substring(path.lastIndexOf('/') + 1).contains(".");
            return clientRoute ? new ModelAndView("forward:/index.html", Map.of(), HttpStatus.OK) : null;
        };
    }
}
