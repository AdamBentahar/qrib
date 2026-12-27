import { GeoPoint } from './geo-point';

export interface City extends GeoPoint {
  name: string;
}

/** Shortcuts for people who would rather not share their position. */
export const CITIES: readonly City[] = [
  { name: 'Casablanca', latitude: 33.5899, longitude: -7.6186 },
  { name: 'Rabat', latitude: 34.0209, longitude: -6.8416 },
  { name: 'Marrakech', latitude: 31.6295, longitude: -7.9811 },
  { name: 'Fès', latitude: 34.0331, longitude: -5.0003 },
  { name: 'Tangier', latitude: 35.7673, longitude: -5.7998 },
  { name: 'Agadir', latitude: 30.4278, longitude: -9.5981 },
];

export const DEFAULT_CITY = CITIES[0];
