import { Injectable, computed, inject, signal } from '@angular/core';
import { AppSettings } from '../../core/settings/app-settings';
import { OpenMap } from './map-provider';

declare global {
  interface Window {
    /** Google calls this when it refuses a key: wrong, expired or not allowed on this domain. */
    gm_authFailure?: () => void;
  }
}

/** Google Maps when the server has a key that works, OpenStreetMap otherwise. */
@Injectable({ providedIn: 'root' })
export class MapLoader {
  private readonly settings = inject(AppSettings);
  private readonly googleRefused = signal(false);

  readonly provider = computed(() =>
    this.settings.value().googleMapsApiKey && !this.googleRefused() ? 'google' : 'openstreetmap',
  );

  async load(): Promise<OpenMap> {
    const key = this.settings.value().googleMapsApiKey;

    if (this.provider() === 'google' && key) {
      window.gm_authFailure = () => this.fallBack();
      const { googleMaps } = await import('./google-map');
      return googleMaps(key);
    }
    const { openMap } = await import('./open-street-map');
    return openMap;
  }

  /** Switches every map to OpenStreetMap for the rest of the visit. */
  fallBack(): void {
    console.warn('Google Maps is not available, using OpenStreetMap instead.');
    this.googleRefused.set(true);
  }
}
