import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Avatar } from '../../shared/avatar/avatar';
import { Auth } from '../auth/auth';
import { Toaster } from '../toast/toaster';

/** The face of the user, and behind it who they are signed in as and the way out. */
@Component({
  selector: 'app-account-menu',
  imports: [Avatar],
  template: `
    @if (user(); as user) {
      <button type="button" class="open" aria-label="Your account" popovertarget="account">
        <app-avatar [portrait]="user.portrait" />
      </button>
      <div id="account" class="menu glass" popover>
        <app-avatar [portrait]="user.portrait" />
        <p>
          <strong class="d-block">{{ user.name }}</strong>
          <span class="email">{{ user.email }}</span>
        </p>
        <button type="button" class="btn btn-quiet w-100" (click)="signOut()">Sign out</button>
      </div>
    }
  `,
  styles: `
    .open {
      display: block;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: none;
      box-shadow: var(--qrib-shadow);
      line-height: 0;

      app-avatar {
        width: 2.75rem;
        height: 2.75rem;
      }
    }

    .menu {
      inset: 4.25rem 0.875rem auto auto;
      width: 17rem;
      padding: 1.5rem 1.25rem 1.25rem;
      border-radius: var(--qrib-radius-panel);
      color: var(--qrib-label);
      text-align: center;
      transform-origin: 100% 0;

      &:popover-open {
        animation: open 0.4s var(--qrib-glide);
      }

      app-avatar {
        width: 4rem;
        height: 4rem;
      }

      p {
        margin: 0.75rem 0 1.25rem;
      }
    }

    .email {
      color: var(--qrib-secondary);
      font-size: 0.9375rem;
    }

    @media (min-width: 768px), (orientation: landscape) and (max-height: 500px) {
      .menu {
        inset: 4.5rem 1rem auto auto;
      }
    }

    @keyframes open {
      from {
        opacity: 0;
        transform: scale(0.9);
      }
    }
  `,
})
export class AccountMenu {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly toaster = inject(Toaster);

  protected readonly user = this.auth.user;

  protected signOut(): void {
    this.auth.signOut().subscribe({
      next: () => void this.router.navigate(['/sign-in']),
      error: () => this.toaster.show('You are still signed in. Try again.'),
    });
  }
}
