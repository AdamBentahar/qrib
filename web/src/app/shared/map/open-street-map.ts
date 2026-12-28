import type { Geometry, Position } from 'geojson';
import { LngLat, Map as MapLibre, Marker, MercatorCoordinate, setWorkerUrl } from 'maplibre-gl';
import type { GeoJSONSource, LngLatLike } from 'maplibre-gl';
import { GeoPoint, pointAt } from '../../core/location/geo-point';
import {
  LANDMARKS,
  REACH_SOURCE,
  STREET_NAMES,
  TILE_SOURCE,
  mapStyle,
  repaint,
  skyFor,
} from './map-style';
import { Camera, fitMargin, Insets, MAX_FIT_ZOOM, MapView, OpenMap, Reach } from './map-view';

const TILE_SIZE = 512;
const TILT = 50;
/** The same for a street or a country. With `maxDuration`, MapLibre would jump to what is far. */
const FLIGHT_MS = 1_700;
const ORBIT_ZOOM = 14.6;
const ORBIT_MS = 240_000;
/** Drawing without a pause drains the battery of a phone. */
const CAN_ORBIT = '(min-width: 992px) and (prefers-reduced-motion: no-preference)';

const toLngLat = ({ latitude, longitude }: GeoPoint): LngLatLike => [longitude, latitude];

/** Draws the map with MapLibre and OpenStreetMap data, which need no key. */
export const openMap: OpenMap = async ({
  element,
  camera,
  insets,
  mood,
  onMove,
  onRest,
  onPick,
}) => {
  // Bundlers do not see the worker. It is copied next to the app, see angular.json.
  setWorkerUrl(new URL('maplibre-gl-worker.mjs', document.baseURI).href);

  const map = new MapLibre({
    container: element,
    style: mapStyle(mood),
    center: toLngLat(centerOf(camera)),
    zoom: ORBIT_ZOOM - 1.5,
    maxPitch: 60,
    attributionControl: { compact: true },
  });
  map.touchZoomRotate.disableRotation();
  map.on('movestart', onMove);
  // Again once every street is there, which can be after the move.
  map.on('idle', onRest);
  map.on('moveend', ({ originalEvent }) => {
    onRest();
    if (originalEvent) {
      const { lat, lng } = map.getCenter().wrap();
      onPick({ latitude: lat, longitude: lng });
    }
  });
  // The credits start folded into their icon, which opens them.
  void map.once('load').then(() => {
    const credits = element.querySelector('.maplibregl-ctrl-attrib');
    credits?.classList.remove('maplibregl-compact-show');
    credits?.removeAttribute('open');
  });
  await map.once('style.load');

  const view: MapView = {
    pin: (pinned, at) => {
      const marker = new Marker({ element: pinned, anchor: 'bottom', subpixelPositioning: true });
      marker.setLngLat(toLngLat(at)).addTo(map);
      return () => marker.remove();
    },
    look: (next, covered) => look(map, next, covered),
    showReach: (reach) =>
      map.getSource<GeoJSONSource>(REACH_SOURCE)?.setData({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: reach ? [circle(reach)] : [] },
      }),
    setMood: (next) => {
      map.setSky(skyFor(next));
      repaint(next).forEach(({ layer, property, value }) =>
        map.setPaintProperty(layer, property as 'fill-color', value),
      );
    },
    nameOf: (place) => nearestName(map, place),
    destroy: () => map.remove(),
  };
  view.look(camera, insets);
  return view;
};

function look(map: MapLibre, camera: Camera, insets: Insets): void {
  switch (camera.kind) {
    case 'fit':
      map.flyTo({
        ...frame(map, camera.points, insets),
        pitch: 0,
        bearing: 0,
        padding: insets,
        duration: FLIGHT_MS,
      });
      break;
    case 'place':
      map.flyTo({
        center: toLngLat(camera.center),
        zoom: camera.zoom,
        // Low over a wide map. Over a strip of one, that would mostly show the sky.
        pitch: map.getContainer().clientHeight - insets.top - insets.bottom > 400 ? TILT : 0,
        bearing: 0,
        padding: insets,
        duration: FLIGHT_MS,
      });
      break;
    case 'orbit':
      map.jumpTo({
        center: toLngLat(camera.center),
        zoom: ORBIT_ZOOM,
        pitch: 58,
        bearing: -20,
        padding: insets,
      });
      if (matchMedia(CAN_ORBIT).matches) {
        map.rotateTo(160, { duration: ORBIT_MS, easing: (progress) => progress });
      }
  }
}

/** The centre and zoom that show all of the points in what is left of the map. */
function frame(map: MapLibre, points: readonly GeoPoint[], insets: Insets) {
  const { clientWidth, clientHeight } = map.getContainer();
  const margin = fitMargin(clientWidth - insets.left - insets.right);
  const room = {
    x: clientWidth - insets.left - insets.right - margin.left - margin.right,
    y: clientHeight - insets.top - insets.bottom - margin.top - margin.bottom,
  };
  const places = points.map((point) => MercatorCoordinate.fromLngLat(toLngLat(point)));
  const x = extent(places.map((place) => place.x));
  const y = extent(places.map((place) => place.y));
  const scale = Math.min(Math.max(room.x, 120) / x.size, Math.max(room.y, 120) / y.size);
  const zoom = Math.min(Math.max(Math.log2(scale / TILE_SIZE), 2), MAX_FIT_ZOOM);
  // There is more room above the points than below, for the bubbles that stand on them.
  const lift = (margin.top - margin.bottom) / 2 / (TILE_SIZE * 2 ** zoom);

  return { center: new MercatorCoordinate(x.middle, y.middle - lift).toLngLat(), zoom };
}

function extent(values: readonly number[]) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { middle: (min + max) / 2, size: Math.max(max - min, Number.EPSILON) };
}

function centerOf(camera: Camera): GeoPoint {
  return camera.kind === 'fit' ? camera.points[0] : camera.center;
}

function circle({ center, km }: Reach): [number, number][] {
  return Array.from({ length: 97 }, (_, index) => {
    const { latitude, longitude } = pointAt(center, (index * 360) / 96, km * 1_000);
    return [longitude, latitude];
  });
}

/** How far each may be to lend its name to a place. */
const NAMED_WITHIN_M = { [LANDMARKS]: 60, [STREET_NAMES]: 120 };

function nearestName(map: MapLibre, { latitude, longitude }: GeoPoint): string | null {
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
