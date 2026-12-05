import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, tap } from 'rxjs';

export interface CurrentUser {
  name: string;
  email: string;
  /** False until the user completes onboarding; the app shows onboarding until then. */
  onboarded: boolean;
}

export type SessionState =
  | { kind: 'checking' }
  | { kind: 'signed-in'; user: CurrentUser }
  | { kind: 'signed-out' }
  | { kind: 'unreachable' };

/** Starts the server-side Google sign-in; Google redirects back to the app when it is done. */
export const GOOGLE_SIGN_IN_URL = '/oauth2/authorization/google';

/**
 * Whether this browser has a signed-in server session (ADR-0002). The session itself lives in an
 * HttpOnly cookie the app cannot read; the server is asked via /api/me.
 */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);
  private readonly current = signal<SessionState>({ kind: 'checking' });
  readonly state = this.current.asReadonly();

  /** Asks the server whether this browser is signed in. Call once at startup. */
  check(): void {
    this.http.get<CurrentUser>('/api/me').subscribe({
      next: (user) => this.current.set({ kind: 'signed-in', user }),
      error: (error: HttpErrorResponse) => {
        // A 401 is already handled by endSessionOn401.
        if (error.status !== 401) this.current.set({ kind: 'unreachable' });
      },
    });
  }

  /** Onboarding just succeeded: enter the app without asking the server again. */
  onboarded(): void {
    const state = this.current();
    if (state.kind === 'signed-in') {
      this.current.set({ kind: 'signed-in', user: { ...state.user, onboarded: true } });
    }
  }

  async signOut(): Promise<void> {
    await firstValueFrom(this.http.post<void>('/api/logout', null));
    this.ended();
  }

  /** The server no longer recognises this session (signed out, expired, or never signed in). */
  ended(): void {
    this.current.set({ kind: 'signed-out' });
  }
}

/** Any API call answered with 401 means the session is gone: show the sign-in screen. */
export const endSessionOn401: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  return next(request).pipe(
    tap({
      error: (error: unknown) => {
        if (
          error instanceof HttpErrorResponse &&
          error.status === 401 &&
          request.url.startsWith('/api/')
        ) {
          session.ended();
        }
      },
    }),
  );
};
