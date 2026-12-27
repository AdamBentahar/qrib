import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../../shared/icon/icon';
import { Auth } from '../auth/auth';
import { Toaster } from '../toast/toaster';

/** The bar at the top. On a phone its navigation moves to the bottom, within reach of a thumb. */
@Component({
  selector: 'app-site-header',
  imports: [Icon, RouterLink, RouterLinkActive],
  templateUrl: './site-header.html',
  styleUrl: './site-header.scss',
})
export class SiteHeader {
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
