import type { Geometry, Position } from 'geojson';
import { LngLat, Map as MapLibre } from 'maplibre-gl';
import { GeoPoint } from '../../core/location/geo-point';
import { LANDMARKS, STREET_NAMES, TILE_SOURCE } from './map-style';

/** How far each may be to lend its name to a place. */
const NAMED_WITHIN_M = { [LANDMARKS]: 60, [STREET_NAMES]: 120 };

/** What people call this place, read from the map itself. Null when nothing near has a name. */
export function nearestName(map: MapLibre, { latitude, longitude }: GeoPoint): string | null {
  const here = new LngLat(longitude, latitude);

  for (const sourceLayer of [LANDMARKS, STREET_NAMES] as const) {
    const [nearest] = map
      .querySourceFeatures(TILE_SOURCE, { sourceLayer })
      .map(({ geometry, properties }) => ({
        name: (properties['name:latin'] ?? properties['name']) as string | undefined,
        metres: Math.min(...pointsOf(geometry).map((point) => here.distanceTo(point))),
      }))
      .filter(({ name, metres }) => name && metres <= NAMED_WITHIN_M[sourceLayer])
      .sort((a, b) => a.metres - b.metres);

    if (nearest?.name) {
      return nearest.name;
    }
  }
  return null;
}

function pointsOf(geometry: Geometry): LngLat[] {
  const toPoint = ([longitude, latitude]: Position) => new LngLat(longitude, latitude);

  switch (geometry.type) {
    case 'Point':
      return [toPoint(geometry.coordinates)];
    case 'LineString':
      return geometry.coordinates.map(toPoint);
    case 'MultiLineString':
      return geometry.coordinates.flat().map(toPoint);
    default:
      return [];
  }
}
