import type { Detail } from '../../core/device/detail';
import { GeoPoint } from '../../core/location/geo-point';

/** What the map looks at. */
export type Camera =
  /** Frames all of these points. */
  | { kind: 'fit'; points: readonly GeoPoint[] }
  /** Flies over to a place, close enough to see its streets. */
  | { kind: 'place'; center: GeoPoint; zoom: number }
  /** Turns slowly above a city, or holds still for a moment. */
  | { kind: 'orbit'; center: GeoPoint; isPaused?: boolean };

/** The part of the map that is covered by the interface, in pixels from each side. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** How far around a point people are close enough to answer. */
export interface Reach {
  center: GeoPoint;
  km: number;
}

/** The light over the city. The last one is for people who have just come to the door. */
export type Mood = 'day' | 'night' | 'arrival';

export interface MapOptions {
  element: HTMLElement;
  camera: Camera;
  insets: Insets;
  mood: Mood;
  detail: Detail;
  /** The device cannot follow: go down a step, or to the given level. */
  onSlow: (to?: Detail) => void;
  /** The map starts to move, by itself or under a hand. */
  onMove: () => void;
  /** The map stands still, or has just finished drawing. */
  onRest: () => void;
  /**
   * The point in the middle of what is not covered, after someone has moved the map there. The
   * flights of the map itself do not count: they can be cut short anywhere.
   */
  onPick: (center: GeoPoint) => void;
  /** Someone taps the map itself, and nobody on it. */
  onTap: () => void;
}

/** An element that stands on the map. */
export interface Pin {
  /** The higher, the closer to the front. */
  raise(level: number): void;
  remove(): void;
}

/** What the app needs from a map, whoever draws it. */
export interface MapView {
  /** Pins an element by the middle of its bottom edge. */
  pin(element: HTMLElement, at: GeoPoint): Pin;
  look(camera: Camera, insets: Insets): void;
  showReach(reach: Reach | null): void;
  setMood(mood: Mood): void;
  setDetail(detail: Detail): void;
  /** Whether a hand moves the map. If not, a swipe over it scrolls the page. */
  setTouchable(isTouchable: boolean): void;
  /** What people call this place: a landmark, a street. Null when the map does not know. */
  nameOf(place: GeoPoint): string | null;
  destroy(): void;
}

/** Opens a map in an element. One implementation per provider, loaded on demand. */
export type OpenMap = (options: MapOptions) => Promise<MapView>;

export const MAX_FIT_ZOOM = 15.5;
/** Room for the bubbles around the points they are pinned to, as far as the map is wide enough. */
export function fitMargin(freeWidth: number): Insets {
  const side = Math.min(freeWidth * 0.28, 136);
  return { top: 88, right: side, bottom: 40, left: side };
}
