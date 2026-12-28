import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Face } from '../../shared/face/face';
import { Icon } from '../../shared/icon/icon';
import { Auth } from '../auth/auth';
import { Toaster } from '../toast/toaster';

/** The face of the user, and behind it who they are signed in as and the way out. */
@Component({
  selector: 'app-account-menu',
  imports: [Face, Icon],
  template: `
    @if (user(); as user) {
      <button type="button" class="open" aria-label="Your account" popovertarget="account">
        <app-face [name]="user.name" />
      </button>
      <div id="account" class="menu" popover>
        <app-face [name]="user.name" />
        <p>
          <strong class="d-block">{{ user.name }}</strong>
          <span class="email">{{ user.email }}</span>
        </p>
        <button type="button" class="btn btn-soft w-100" (click)="signOut()">
          <app-icon class="me-2" name="sign-out" />Sign out
        </button>
      </div>
    }
  `,
  styles: `
    .open {
      display: block;
      padding: 0;
      border: 0.1875rem solid var(--qrib-white);
      border-radius: 50%;
      background: var(--qrib-white);
      box-shadow: var(--qrib-shadow-float);
      line-height: 0;
      transition: transform 0.35s var(--qrib-spring);

      &:hover {
        transform: scale(1.08) rotate(-6deg);
      }

      app-face {
        width: 2.5rem;
        height: 2.5rem;
      }
    }

    .menu {
      inset: 4.5rem 0.75rem auto auto;
      width: 17rem;
      padding: 1.5rem;
      border: 0;
      border-radius: var(--qrib-radius-sheet);
      box-shadow: var(--qrib-shadow-float);
      color: var(--qrib-ink);
      text-align: center;

      &:popover-open {
        animation: open 0.35s var(--qrib-spring);
      }

      app-face {
        width: 4.5rem;
        height: 4.5rem;
      }

      p {
        margin: 0.75rem 0 1.25rem;
      }
    }

    .email {
      color: var(--qrib-slate);
      font-size: 0.9375rem;
    }

    @media (min-width: 768px) {
      .menu {
        inset: auto auto 1rem 7.25rem;
      }
    }

    @keyframes open {
      from {
        opacity: 0;
        transform: scale(0.85);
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
