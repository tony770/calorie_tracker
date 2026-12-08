import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig, playgroundConfig } from './app/app.config';
import { App } from './app/app';
import { loadPlayground } from './app/dev/playground-entry';

/** /playground starts the dev-only playground instead of the app; production has none. */
async function start() {
  if (loadPlayground && window.location.pathname === '/playground') {
    return bootstrapApplication(await loadPlayground(), playgroundConfig);
  }
  return bootstrapApplication(App, appConfig);
}

start().catch((err) => console.error(err));
