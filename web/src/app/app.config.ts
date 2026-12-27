import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideSignalFormsConfig } from '@angular/forms/signals';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { forkJoin } from 'rxjs';
import { routes } from './app.routes';
import { caseInterceptor } from './core/api/case-interceptor';
import { Auth } from './core/auth/auth';
import { sessionInterceptor } from './core/auth/session-interceptor';
import { AppSettings } from './core/settings/app-settings';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions({ skipInitialTransition: true }),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    provideHttpClient(withInterceptors([sessionInterceptor, caseInterceptor])),
    provideSignalFormsConfig({
      classes: { 'is-invalid': ({ state }) => state().touched() && state().invalid() },
    }),
    // The guards and the map need to know these before the first page is shown.
    provideAppInitializer(() => forkJoin([inject(Auth).restore(), inject(AppSettings).load()])),
  ],
};
