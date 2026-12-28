import type { Geometry, Position } from 'geojson';
import { LngLat, Map as MapLibre, Marker, MercatorCoordinate, setWorkerUrl } from 'maplibre-gl';
import type { GeoJSONSource, LngLatLike } from 'maplibre-gl';
import type { Detail } from '../../core/device/detail';
import { GeoPoint, pointAt } from '../../core/location/geo-point';
import { watchFrames } from './frame-watch';
import {
  BUILDINGS,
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
const FLIGHT_MS = 900;
/** Over the strip of map that a phone shows, a long trip is only a wait. */
const SHORT_FLIGHT_MS = 600;
const ORBIT_ZOOM = 14.6;
const ORBIT_MS = 240_000;
/** Drawing without a pause drains the battery of a phone. */
const CAN_ORBIT = '(min-width: 992px) and (prefers-reduced-motion: no-preference)';

/** Each pixel costs time, and more than two for each point can hardly be seen. */
const SHARPNESS: Record<Detail, number> = { full: 2, light: 1.5, still: 1 };
/** What browsers call the graphics chip of a computer that has none. */
const NO_CHIP = /swiftshader|llvmpipe|softpipe|basic render/i;

const toLngLat = ({ latitude, longitude }: GeoPoint): LngLatLike => [longitude, latitude];

/** Draws the map with MapLibre and OpenStreetMap data, which need no key. */
export const openMap: OpenMap = async ({
  element,
  camera,
  insets,
  mood,
  detail,
  onSlow,
  onMove,
  onRest,
  onPick,
  onTap,
}) => {
  // Bundlers do not see the worker. It is copied next to the app, see angular.json.
  setWorkerUrl(new URL('maplibre-gl-worker.mjs', document.baseURI).href);

  if (detail === 'full' && hasNoChip()) {
    detail = 'still';
    onSlow('still');
  }

  const map = new MapLibre({
    container: element,
    style: mapStyle(mood),
    center: toLngLat(centerOf(camera)),
    zoom: ORBIT_ZOOM - 1.5,
    maxPitch: 60,
    pixelRatio: sharpness(detail),
    fadeDuration: detail === 'still' ? 0 : 100,
    renderWorldCopies: false,
    refreshExpiredTiles: false,
    attributionControl: { compact: true },
  });
  map.touchZoomRotate.disableRotation();
  const onFrame = watchFrames(onSlow);
  map.on('render', () => onFrame(map.isMoving() ? performance.now() : null));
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
  map.on('click', ({ originalEvent }) => {
    // Not when it is for someone who stands on the map.
    if (originalEvent.target === map.getCanvas()) {
      onTap();
    }
  });
  // The credits start folded into their icon, which opens them.
  void map.once('load').then(() => {
    const credits = element.querySelector('.maplibregl-ctrl-attrib');
    credits?.classList.remove('maplibregl-compact-show');
    credits?.removeAttribute('open');
  });
  await map.once('style.load');
  showBuildings(map, detail);

  let shownMood = mood;
  const pilot = new Pilot(map, detail);
  const view: MapView = {
    pin: (pinned, at) => {
      const marker = new Marker({ element: pinned, anchor: 'bottom', subpixelPositioning: true });
      marker.setLngLat(toLngLat(at)).addTo(map);
      return () => marker.remove();
    },
    look: (next, covered) => pilot.look(next, covered),
    showReach: (reach) =>
      map.getSource<GeoJSONSource>(REACH_SOURCE)?.setData({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: reach ? [circle(reach)] : [] },
      }),
    setMood: (next) => {
      if (next === shownMood) {
        return;
      }
      shownMood = next;
      map.setSky(skyFor(next));
      repaint(next).forEach(({ layer, property, value }) =>
        map.setPaintProperty(layer, property as 'fill-color', value),
      );
    },
    setDetail: (next) => {
      if (map.getPixelRatio() !== sharpness(next)) {
        map.setPixelRatio(sharpness(next));
      }
      showBuildings(map, next);
      pilot.setDetail(next);
    },
    setTouchable: (isTouchable) => {
      // Without these, MapLibre also leaves the swipes to the browser.
      for (const gesture of [
        map.dragPan,
        map.touchZoomRotate,
        map.touchPitch,
        map.doubleClickZoom,
      ]) {
        if (isTouchable) {
          gesture.enable();
        } else {
          gesture.disable();
        }
      }
      map.touchZoomRotate.disableRotation();
    },
    nameOf: (place) => nearestName(map, place),
    destroy: () => map.remove(),
  };
  view.look(camera, insets);
  return view;
};

const sharpness = (detail: Detail) => Math.min(devicePixelRatio, SHARPNESS[detail]);

/** Whether the processor has to draw everything, which it can do, but not many times a second. */
function hasNoChip(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  const names = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl?.getParameter(names?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return NO_CHIP.test(name);
}

function showBuildings(map: MapLibre, detail: Detail): void {
  map.setLayoutProperty(BUILDINGS, 'visibility', detail === 'still' ? 'none' : 'visible');
}

/** Takes the map where the page wants it: in flight if the device can follow, at once if not. */
class Pilot {
  private last: Camera | null = null;
  private lastGoal = '';

  constructor(
    private readonly map: MapLibre,
    private detail: Detail,
  ) {}

  setDetail(detail: Detail): void {
    this.detail = detail;
    if (detail === 'still' && this.last?.kind === 'orbit') {
      this.map.stop();
    }
  }

  look(camera: Camera, insets: Insets): void {
    const { map, last } = this;
    const goalKey = JSON.stringify([camera, insets]);
    if (goalKey === this.lastGoal) {
      return;
    }
    this.lastGoal = goalKey;
    this.last = camera;

    if (camera.kind === 'orbit') {
      if (last?.kind !== 'orbit' || !camera.isPaused) {
        this.orbit(camera.center, insets, last?.kind === 'orbit' ? map.getBearing() : -20);
      }
      if (camera.isPaused) {
        map.stop();
      }
      return;
    }

    const goal =
      camera.kind === 'fit'
        ? { ...frame(map, camera.points, insets), pitch: 0 }
        : { center: toLngLat(camera.center), zoom: camera.zoom, pitch: this.tilt(insets) };
    const view = { ...goal, bearing: 0, padding: insets };
    // The first time, there is nowhere to come from.
    if (last === null || this.detail === 'still') {
      map.jumpTo(view);
    } else {
      const isNarrow = map.getContainer().clientWidth < 768;
      map.flyTo({ ...view, duration: isNarrow ? SHORT_FLIGHT_MS : FLIGHT_MS });
    }
  }

  /** Low over a wide map. Over a strip of one, that would mostly show the sky. */
  private tilt({ top, bottom }: Insets): number {
    const height = this.map.getContainer().clientHeight - top - bottom;
    return height > 400 && this.detail !== 'still' ? TILT : 0;
  }

  private orbit(center: GeoPoint, insets: Insets, bearing: number): void {
    this.map.jumpTo({
      center: toLngLat(center),
      zoom: ORBIT_ZOOM,
      pitch: this.detail === 'still' ? 0 : 58,
      bearing,
      padding: insets,
    });
    if (matchMedia(CAN_ORBIT).matches && this.detail !== 'still') {
      this.map.rotateTo(bearing + 179, { duration: ORBIT_MS, easing: (progress) => progress });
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
