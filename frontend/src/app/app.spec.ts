import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';
import { provideRouter } from '@angular/router';
import { provideApiHttpClient } from './app.config';
import { routes } from './app.routes';

/** Frontend unit tests: the app shell through its rendered page, with the API faked at the HTTP boundary. */
describe('App shell', () => {
  let api: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideApiHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
    api = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  });

  async function render() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return fixture;
  }

  async function settle(fixture: Awaited<ReturnType<typeof render>>) {
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function signedOut() {
    api.expectOne('/api/me').flush(null, { status: 401, statusText: 'Unauthorized' });
  }

  /** Answers the session check as signed in; the app then asks for the status message. */
  function signedInAs(name: string) {
    api.expectOne('/api/me').flush({ name, email: 'alice@example.com', onboarded: true });
    TestBed.tick();
    return api.expectOne('/api/status');
  }

  it('shows the sign-in screen when there is no session', async () => {
    const fixture = await render();
    signedOut();
    const page = await settle(fixture);

    const signIn = page.querySelector<HTMLAnchorElement>('[data-testid="sign-in-with-google"]');
    expect(signIn?.getAttribute('href')).toBe('/oauth2/authorization/google');
    expect(page.querySelector('[data-testid="status-message"]')).toBeNull();
  });

  it('shows the signed-in user and the status message', async () => {
    const fixture = await render();
    signedInAs('Alice').flush({ message: 'All systems go' });
    const page = await settle(fixture);

    expect(page.querySelector('[data-testid="signed-in-as"]')?.textContent).toContain('Alice');
    expect(page.querySelector('[data-testid="status-message"]')?.textContent).toContain(
      'All systems go',
    );
  });

  it('shows the five bottom tabs, and an unbuilt tab leads to its placeholder', async () => {
    const fixture = await render();
    signedInAs('Alice').flush({ message: 'All systems go' });
    let page = await settle(fixture);

    const tabs = [...page.querySelectorAll('[data-testid^="tab-"]')].map((tab) =>
      tab.textContent?.trim(),
    );
    expect(tabs).toEqual(['Home', 'Diary', 'Workouts', 'Progress', 'Profile']);

    page.querySelector<HTMLAnchorElement>('[data-testid="tab-diary"]')!.click();
    page = await settle(fixture);
    window.history.replaceState(null, '', '/');

    expect(page.querySelector('[data-testid="coming-soon"] h2')?.textContent).toBe('Diary');
  });

  it('signs out with the CSRF token and returns to the sign-in screen', async () => {
    document.cookie = 'XSRF-TOKEN=token-from-server';
    const fixture = await render();
    signedInAs('Alice').flush({ message: 'All systems go' });
    let page = await settle(fixture);

    page.querySelector<HTMLButtonElement>('[data-testid="sign-out"]')!.click();
    const logout = api.expectOne((request) => request.url === '/api/logout');
    expect(logout.request.method).toBe('POST');
    expect(logout.request.headers.get('X-XSRF-TOKEN')).toBe('token-from-server');
    logout.flush(null, { status: 204, statusText: 'No Content' });
    page = await settle(fixture);

    expect(page.querySelector('[data-testid="sign-in-with-google"]')).not.toBeNull();
  });

  it('returns to the sign-in screen when the session ends while the app is open', async () => {
    const fixture = await render();
    signedInAs('Alice').flush(null, { status: 401, statusText: 'Unauthorized' });
    const page = await settle(fixture);

    expect(page.querySelector('[data-testid="sign-in-with-google"]')).not.toBeNull();
  });

  it('tells the user when Google sign-in failed', async () => {
    window.history.replaceState(null, '', '/?sign-in-failed');
    const fixture = await render();
    signedOut();
    const page = await settle(fixture);
    window.history.replaceState(null, '', '/');

    expect(page.querySelector('[data-testid="sign-in-failed"]')).not.toBeNull();
  });
});
