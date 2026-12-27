import { Routes } from '@angular/router';
import { signedInOnly, visitorsOnly } from './core/auth/auth-guards';

export const routes: Routes = [
  {
    path: '',
    canActivateChild: [signedInOnly],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Nearby questions | Qrib',
        loadComponent: () => import('./features/nearby/nearby-page').then((m) => m.NearbyPage),
      },
      {
        path: 'ask',
        title: 'Ask a question | Qrib',
        loadComponent: () => import('./features/ask/ask-page').then((m) => m.AskPage),
      },
      {
        path: 'questions/:id',
        title: 'Question | Qrib',
        loadComponent: () =>
          import('./features/question/question-page').then((m) => m.QuestionPage),
      },
      {
        path: 'favorites',
        title: 'Favorites | Qrib',
        loadComponent: () =>
          import('./features/favorites/favorites-page').then((m) => m.FavoritesPage),
      },
    ],
  },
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
  { path: '**', redirectTo: '' },
];
