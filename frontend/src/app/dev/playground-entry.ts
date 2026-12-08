import { Type } from '@angular/core';

/**
 * How main.ts finds the dev-only playground. The production build replaces this file with
 * playground-entry.prod.ts (angular.json `fileReplacements`), so the playground is not in the
 * production bundle at all and /playground is just an unknown route there.
 */
export const loadPlayground: (() => Promise<Type<unknown>>) | null = () =>
  import('./playground').then((m) => m.Playground);
