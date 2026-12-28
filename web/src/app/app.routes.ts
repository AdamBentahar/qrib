import { Routes } from '@angular/router';
import { signedInOnly, visitorsOnly } from './core/auth/auth-guards';
import type { SheetData } from './core/layout/shell';

const sheet = (data: SheetData): SheetData => data;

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
  {
    path: '',
    canActivateChild: [signedInOnly],
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Nearby questions | Qrib',
        data: sheet({ mapShare: 0.42 }),
        loadComponent: () => import('./features/nearby/nearby-page').then((m) => m.NearbyPage),
      },
      {
        path: 'location',
        title: 'Where are you? | Qrib',
        data: sheet({ mapShare: 0.42, isFocused: true }),
        loadComponent: () =>
          import('./features/location/location-page').then((m) => m.LocationPage),
      },
      {
        path: 'ask',
        title: 'Ask a question | Qrib',
        data: sheet({ mapShare: 0.38, isFocused: true }),
        loadComponent: () => import('./features/ask/ask-page').then((m) => m.AskPage),
      },
      {
        path: 'questions/:id',
        title: 'Question | Qrib',
        data: sheet({ mapShare: 0.28, isFocused: true }),
        loadComponent: () =>
          import('./features/question/question-page').then((m) => m.QuestionPage),
      },
      {
        path: 'favorites',
        title: 'Favorites | Qrib',
        data: sheet({ mapShare: 0.3 }),
        loadComponent: () =>
          import('./features/favorites/favorites-page').then((m) => m.FavoritesPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
