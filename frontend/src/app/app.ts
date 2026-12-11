import { Component, inject } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterOutlet } from '@angular/router';
import { Onboarding } from './onboarding/onboarding';
import { GOOGLE_SIGN_IN_URL, Session } from './session';
import { TabBar } from './ui/tab-bar';
import { UndoToast } from './ui/undo-toast';

interface Status {
  message: string;
}

@Component({
  selector: 'app-root',
  imports: [Onboarding, RouterOutlet, TabBar, UndoToast],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly session = inject(Session);
  protected readonly googleSignInUrl = GOOGLE_SIGN_IN_URL;
  /** Spring redirects to /?sign-in-failed when Google sign-in does not complete. */
  protected readonly signInFailed = new URLSearchParams(window.location.search).has(
    'sign-in-failed',
  );

  /** Loaded only once signed in. */
  protected readonly status = httpResource<Status>(() =>
    this.session.state().kind === 'signed-in' ? '/api/status' : undefined,
  );

  constructor() {
    this.session.check();
  }

  protected signOut(): void {
    this.session.signOut().catch(() => {
      // The session may already be gone (a 401 ends it anyway); otherwise stay put.
    });
  }
}
