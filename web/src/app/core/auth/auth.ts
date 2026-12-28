import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { Conversations } from '../api/conversations';
import { User } from '../api/models';
import { Drafts } from '../drafts/drafts';
import { ViewerLocation } from '../location/viewer-location';

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  name: string;
  portrait: number;
}

interface UserBody<T = User> {
  user: T;
}

/** Who is signed in. The session itself is a cookie that scripts cannot read. */
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly location = inject(ViewerLocation);
  private readonly drafts = inject(Drafts);
  private readonly conversations = inject(Conversations);
  private readonly current = signal<User | null>(null);

  readonly user = this.current.asReadonly();
  readonly isSignedIn = computed(() => this.current() !== null);

  /** Picks up the session of a previous visit. */
  restore(): Observable<User | null> {
    return this.http.get<UserBody<User | null>>('/api/v1/session').pipe(
      catchError(() => of({ user: null })),
      map(({ user }) => user),
      tap((user) => this.current.set(user)),
    );
  }

  signUp(registration: Registration): Observable<User> {
    return this.startSession('/api/v1/registration', registration);
  }

  signIn(credentials: Credentials): Observable<User> {
    return this.startSession('/api/v1/session', credentials);
  }

  signOut(): Observable<void> {
    return this.http.delete<void>('/api/v1/session').pipe(tap(() => this.forget()));
  }

  /** Forgets the user without telling the server, for when the server already did. */
  forget(): void {
    this.current.set(null);
    this.location.forget();
    this.drafts.forgetAll();
    this.conversations.forgetAll();
  }

  private startSession(url: string, user: Credentials): Observable<User> {
    return this.http.post<UserBody>(url, { user }).pipe(
      map((body) => body.user),
      tap((signedIn) => this.current.set(signedIn)),
    );
  }
}
