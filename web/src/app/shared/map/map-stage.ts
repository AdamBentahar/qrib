import { Injectable, computed, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { DEFAULT_CITY } from '../../core/location/cities';
import { GeoPoint } from '../../core/location/geo-point';
import { Camera, Insets, Reach } from './map-view';

/** Someone on the map: with something to say, or the user themselves. */
export interface Bubble extends GeoPoint {
  id: string;
  portrait: number;
  /** What they say. Empty for the user, and for people who are only there. */
  text: string;
  /** A question opens when it is clicked. A scene is only there to be watched. */
  kind: 'question' | 'viewer' | 'scene';
  /** Whether it still waits for an answer. */
  isWaiting?: boolean;
}

export interface Scene {
  camera: Camera;
  bubbles: readonly Bubble[];
  /** Whether the user is still at the door. */
  isArrival: boolean;
  reach: Reach | null;
  /** The bubble that stays in the middle while the map moves under it, to choose a place. */
  picking: Pick<Bubble, 'portrait' | 'text' | 'kind'> | null;
}

const OPENING: Scene = {
  camera: { kind: 'orbit', center: DEFAULT_CITY },
  bubbles: [],
  isArrival: false,
  reach: null,
  picking: null,
};

/**
 * The one map of the app, which stays while pages come and go. Each page says what the map should
 * show, and the map travels there from wherever it was.
 */
@Injectable({ providedIn: 'root' })
export class MapStage {
  private readonly current = signal(OPENING);

  readonly scene = this.current.asReadonly();
  readonly insets = signal<Insets>({ top: 0, right: 0, bottom: 0, left: 0 });
  /** The bubble to bring forward, because the pointer is on it or on its card. */
  readonly activeId = signal<string | null>(null);
  /** The question that has just been posted. Its news spreads over the map in waves. */
  readonly announcedId = signal<string | null>(null);
  /** Where someone has moved the map to. Null until they do. */
  readonly picked = signal<GeoPoint | null>(null);
  /** What people call the place in the middle of the map, if the map knows. */
  readonly pickedName = signal<string | null>(null);
  /** Whether a hand moves the map, rather than the page over it. */
  readonly isTouchable = signal(true);
  /** Someone taps the map itself. */
  readonly tapped = new Subject<void>();
  readonly isPicking = computed(() => this.current().picking !== null);

  /** What is left out goes back to nothing. */
  show(scene: Partial<Scene> & Pick<Scene, 'camera'>): void {
    this.current.set({ ...OPENING, ...scene });
  }
}
