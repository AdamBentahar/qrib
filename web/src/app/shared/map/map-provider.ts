import { GeoPoint } from '../../core/location/geo-point';

export interface MapMarker extends GeoPoint {
  id: string;
  label: string;
  kind: 'question' | 'viewer';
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
  fit(points: readonly GeoPoint[]): void;
  moveTo(center: GeoPoint): void;
  destroy(): void;
}

/** Opens a map in an element. One implementation per provider, loaded on demand. */
export type OpenMap = (options: MapOptions) => Promise<MapView>;

export const MAX_FIT_ZOOM = 16;
export const FIT_PADDING_PX = 64;
