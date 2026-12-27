import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Auth } from './core/auth/auth';
import { SiteHeader } from './core/layout/site-header';
import { ToastOutlet } from './core/toast/toast-outlet';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SiteHeader, ToastOutlet],
  template: `
    <button type="button" class="btn btn-primary skip-link" (click)="content.focus()">
      Skip to content
    </button>
    <app-site-header />
    <main #content tabindex="-1" [class.with-tab-bar]="isSignedIn()">
      <router-outlet />
    </main>
    <app-toast-outlet />
  `,
  styles: `
    main:focus {
      outline: none;
    }

    @media (max-width: 767.98px) {
      .with-tab-bar {
        padding-bottom: var(--qrib-tab-bar-height);
      }
    }
  `,
})
export class App {
  protected readonly isSignedIn = inject(Auth).isSignedIn;
}
