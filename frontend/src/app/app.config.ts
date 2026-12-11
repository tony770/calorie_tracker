import {
  ApplicationConfig,
  EnvironmentProviders,
  provideBrowserGlobalErrorListeners,
  isDevMode,
} from '@angular/core';
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
  withXsrfConfiguration,
} from '@angular/common/http';
import { TitleStrategy, provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { AppTitle } from './app-title';
import { routes } from './app.routes';
import { endSessionOn401 } from './session';

/**
 * HttpClient as the API expects it: on state-changing requests Angular copies the XSRF-TOKEN cookie
 * Spring Security sets into the X-XSRF-TOKEN header (CSRF protection, ADR-0002).
 */
export function provideApiHttpClient(): EnvironmentProviders {
  return provideHttpClient(
    withFetch(),
    withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
    withInterceptors([endSessionOn401]),
  );
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideApiHttpClient(),
    provideRouter(routes),
    { provide: TitleStrategy, useClass: AppTitle },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};

/** The dev-only playground (src/app/dev): no API, no session; a router only for the tab bar's links. */
export const playgroundConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter([{ path: '**', children: [] }])],
};
