import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideSignalFormsConfig } from '@angular/forms/signals';
import {
  PreloadAllModules,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
  withRouterConfig,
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
      // The other pages come in while people read the first one, so that no tap waits for code.
      withPreloading(PreloadAllModules),
      // Without this, going back home is ignored while another page is still opening.
      withRouterConfig({ onSameUrlNavigation: 'reload' }),
    ),
    provideHttpClient(withInterceptors([sessionInterceptor, caseInterceptor])),
    provideSignalFormsConfig({
      classes: { 'is-invalid': ({ state }) => state().touched() && state().invalid() },
    }),
    // The guards and the map need to know these before the first page is shown.
    provideAppInitializer(() => forkJoin([inject(Auth).restore(), inject(AppSettings).load()])),
  ],
};
