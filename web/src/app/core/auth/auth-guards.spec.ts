import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Auth } from './auth';
import { signedInOnly, visitorsOnly } from './auth-guards';

describe('auth guards', () => {
  const check = (guard: typeof signedInOnly, url: string) =>
    String(
      TestBed.runInInjectionContext(() =>
        guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
      ),
    );

  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }),
  );

  it('sends a visitor to sign in, and remembers where they were going', () => {
    expect(check(signedInOnly, '/questions/1')).toBe('/sign-in?returnTo=%2Fquestions%2F1');
    expect(check(signedInOnly, '/')).toBe('/sign-in');
    expect(check(visitorsOnly, '/sign-in')).toBe('true');
  });

  it('lets a signed-in user through, and keeps them away from the sign-in page', () => {
    TestBed.inject(Auth).restore().subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/session')
      .flush({ user: { id: '1', email: 'amine@example.com', name: 'Amine' } });

    expect(check(signedInOnly, '/questions/1')).toBe('true');
    expect(check(visitorsOnly, '/sign-in')).toBe('/');
  });
});
