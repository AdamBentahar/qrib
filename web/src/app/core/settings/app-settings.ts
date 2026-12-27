import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, map, of, tap } from 'rxjs';
import { Settings } from '../api/models';

const DEFAULTS: Settings = { answerRadiusKm: 10, googleMapsApiKey: null };

/** How the server is configured. Loaded once, before the first page. */
@Injectable({ providedIn: 'root' })
export class AppSettings {
  private readonly http = inject(HttpClient);
  private readonly current = signal(DEFAULTS);

  readonly value = this.current.asReadonly();

  load() {
    return this.http.get<{ settings: Settings }>('/api/v1/settings').pipe(
      map(({ settings }) => settings),
      catchError(() => of(DEFAULTS)),
      tap((settings) => this.current.set(settings)),
    );
  }
}
