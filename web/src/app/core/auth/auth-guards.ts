import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth';

/** Sends visitors to the sign-in page, then back to where they were going. */
export const signedInOnly: CanActivateFn = (_route, state) =>
  inject(Auth).isSignedIn() ||
  inject(Router).createUrlTree(['/sign-in'], {
    queryParams: state.url === '/' ? {} : { returnTo: state.url },
  });

export const visitorsOnly: CanActivateFn = () =>
  !inject(Auth).isSignedIn() || inject(Router).createUrlTree(['/']);
