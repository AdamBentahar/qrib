import { Injectable, computed, signal } from '@angular/core';
import { GeoPoint } from './geo-point';

const STORAGE_KEY = 'qrib.location';

export interface ViewerPlace extends GeoPoint {
  /** What to call the place in the interface: "Casablanca", "your current location"... */
  label: string;
}

/** Where the user is, either measured by the device or chosen by hand. Remembered between visits. */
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

  /** Asks the device for its position. Rejects with a message that can be shown as it is. */
  async detect(): Promise<ViewerPlace> {
    const { coords } = await currentPosition();
    const place = {
      latitude: coords.latitude,
      longitude: coords.longitude,
      label: 'your current location',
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
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as ViewerPlace | null;
  } catch {
    return null;
  }
}

function store(place: ViewerPlace): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(place));
  } catch {
    // Private browsing can refuse storage. The location still works for this visit.
  }
}
