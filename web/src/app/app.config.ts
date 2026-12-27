import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideSignalFormsConfig } from '@angular/forms/signals';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { caseInterceptor } from './core/api/case-interceptor';
import { Auth } from './core/auth/auth';
import { sessionInterceptor } from './core/auth/session-interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    provideHttpClient(withInterceptors([sessionInterceptor, caseInterceptor])),
    provideSignalFormsConfig({
      classes: { 'is-invalid': ({ state }) => state().touched() && state().invalid() },
    }),
    // The guards need to know this before the first page is shown.
    provideAppInitializer(() => inject(Auth).restore()),
  ],
};
