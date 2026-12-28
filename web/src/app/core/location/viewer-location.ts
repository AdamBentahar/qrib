import { Injectable, computed, signal } from '@angular/core';
import { GeoPoint } from './geo-point';

const STORAGE_KEY = 'qrib.location';
/** After this long, someone may well be somewhere else. */
const MEASURE_LIFETIME_MS = 60 * 60 * 1_000;

export interface ViewerPlace extends GeoPoint {
  /** What to call the place in the interface: "Casablanca", "you"... */
  label: string;
  /** When the device measured it, as a timestamp. Absent from a place chosen by hand. */
  measuredAt?: number;
}

/**
 * Where the user is, either measured by the device or chosen by hand. A chosen place is remembered
 * between visits, a measured one for an hour.
 */
@Injectable({ providedIn: 'root' })
export class ViewerLocation {
  private readonly current = signal<ViewerPlace | null>(restore());

  readonly place = this.current.asReadonly();
  readonly point = computed<GeoPoint | null>(() => {
    const place = this.current();
    return place && { latitude: place.latitude, longitude: place.longitude };
  });

  choose(place: ViewerPlace): void {
    this.current.set(place);
    store(place);
  }

  /** Forgets the place, so that the next person on this browser does not inherit it. */
  forget(): void {
    this.current.set(null);
    store(null);
  }

  /** Whether the device can be asked without a question popping up, because people said yes before. */
  async isAllowed(): Promise<boolean> {
    try {
      return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted';
    } catch {
      return false;
    }
  }

  /** Asks the device for its position. Rejects with a message that can be shown as it is. */
  async detect(): Promise<ViewerPlace> {
    const { coords } = await currentPosition();
    const place = {
      latitude: coords.latitude,
      longitude: coords.longitude,
      label: 'you',
      measuredAt: Date.now(),
    };
    this.choose(place);
    return place;
  }
}

function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This browser cannot share its location. Choose a place instead.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      resolve,
      (error) => reject(new Error(explain(error))),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}

function explain(error: GeolocationPositionError): string {
  return error.code === error.PERMISSION_DENIED
    ? 'Location access is blocked. Allow it in your browser settings, or choose a place instead.'
    : 'Your location could not be found. Try again, or choose a place instead.';
}

function restore(): ViewerPlace | null {
  try {
    const place = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as ViewerPlace | null;
    const isOutdated = Date.now() - (place?.measuredAt ?? Infinity) > MEASURE_LIFETIME_MS;
    return isOutdated ? null : place;
  } catch {
    return null;
  }
}

function store(place: ViewerPlace | null): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(place));
  } catch {
    // Private browsing can refuse storage. The location still works for this visit.
  }
}
