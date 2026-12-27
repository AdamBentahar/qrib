import { Routes } from '@angular/router';
import { visitorsOnly } from './core/auth/auth-guards';

export const routes: Routes = [
  {
    path: 'sign-in',
    title: 'Sign in | Qrib',
    canActivate: [visitorsOnly],
    loadComponent: () => import('./features/welcome/sign-in-page').then((m) => m.SignInPage),
  },
  {
    path: 'sign-up',
    title: 'Create your account | Qrib',
    canActivate: [visitorsOnly],
    loadComponent: () => import('./features/welcome/sign-up-page').then((m) => m.SignUpPage),
  },
  { path: '**', redirectTo: 'sign-in' },
];
