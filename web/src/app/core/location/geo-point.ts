export interface GeoPoint {
  latitude: number;
  longitude: number;
}

const COMPASS_POINTS = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
] as const;

export type CompassPoint = (typeof COMPASS_POINTS)[number];

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

/** The direction to set off in, in degrees clockwise from north. */
export function bearingBetween(from: GeoPoint, to: GeoPoint): number {
  const fromLatitude = toRadians(from.latitude);
  const toLatitude = toRadians(to.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);

  const y = Math.sin(longitudeDelta) * Math.cos(toLatitude);
  const x =
    Math.cos(fromLatitude) * Math.sin(toLatitude) -
    Math.sin(fromLatitude) * Math.cos(toLatitude) * Math.cos(longitudeDelta);

  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

export function compassPoint(bearing: number): CompassPoint {
  return COMPASS_POINTS[Math.round(bearing / 45) % COMPASS_POINTS.length];
}

/** The point this many metres away in a direction. Close enough for drawing, up to a few hundred km. */
export function pointAt(from: GeoPoint, bearing: number, metres: number): GeoPoint {
  const metresPerDegree = 111_320;
  const latitude = from.latitude + (Math.cos(toRadians(bearing)) * metres) / metresPerDegree;
  const shrink = Math.cos(toRadians(from.latitude));

  return {
    latitude,
    longitude:
      from.longitude + (Math.sin(toRadians(bearing)) * metres) / (metresPerDegree * shrink),
  };
}

export function isSamePoint(a: GeoPoint, b: GeoPoint): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude;
}
