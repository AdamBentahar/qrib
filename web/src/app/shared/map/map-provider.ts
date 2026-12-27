import { GeoPoint } from '../../core/location/geo-point';

export interface MapMarker extends GeoPoint {
  id: string;
  label: string;
  /** What to write on the map itself, such as a distance. The label joins it when it is active. */
  tag: string;
  kind: 'question' | 'viewer' | 'limit';
  /** Whether it still waits for an answer. */
  isWaiting?: boolean;
}

/** How far around a point people are close enough to answer. */
export interface Reach {
  center: GeoPoint;
  km: number;
}

export interface MapOptions {
  element: HTMLElement;
  center: GeoPoint;
  zoom: number;
  /** Whether a click on the map brings that point to the centre. */
  centerOnClick: boolean;
  onMove: (center: GeoPoint) => void;
  onSelect: (markerId: string) => void;
}

/** What the app needs from a map, whoever draws it. */
export interface MapView {
  showMarkers(markers: readonly MapMarker[]): void;
  activate(markerId: string | null): void;
  showReach(reach: Reach | null): void;
  fit(points: readonly GeoPoint[]): void;
  moveTo(center: GeoPoint): void;
  destroy(): void;
}

/** Opens a map in an element. One implementation per provider, loaded on demand. */
export type OpenMap = (options: MapOptions) => Promise<MapView>;

export const MAX_FIT_ZOOM = 16;
export const FIT_PADDING_PX = 56;

/** Below this zoom a whole region fits on the map, and tags would cover each other. */
const FAR_ZOOM = 12;

export function markAsFar(element: HTMLElement, zoom: number): void {
  element.classList.toggle('is-far', zoom < FAR_ZOOM);
}
