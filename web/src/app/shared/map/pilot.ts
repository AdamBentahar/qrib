import { Map as MapLibre, MercatorCoordinate } from 'maplibre-gl';
import type { LngLatLike } from 'maplibre-gl';
import type { Detail } from '../../core/device/detail';
import { GeoPoint } from '../../core/location/geo-point';
import { Camera, Insets, MAX_FIT_ZOOM, fitMargin } from './map-view';

export const ORBIT_ZOOM = 14.6;

const TILE_SIZE = 512;
const TILT = 50;
/** The same for a street or a country. With `maxDuration`, MapLibre would jump to what is far. */
const FLIGHT_MS = 900;
/** Over the strip of map that a phone shows, a long trip is only a wait. */
const SHORT_FLIGHT_MS = 600;
const ORBIT_MS = 240_000;
/** Drawing without a pause drains the battery of a phone. */
const CAN_ORBIT = '(min-width: 992px) and (prefers-reduced-motion: no-preference)';

export const toLngLat = ({ latitude, longitude }: GeoPoint): LngLatLike => [longitude, latitude];

/** Takes the map where the page wants it: in flight if the device can follow, at once if not. */
export class Pilot {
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
    if (camera.kind === 'place' && JSON.stringify(camera) === JSON.stringify(last)) {
      this.reframe(insets);
      return;
    }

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

  /**
   * Only the interface has changed. What is in the middle stays there: someone may have moved the
   * map to choose a place, and must not lose it.
   */
  private reframe(insets: Insets): void {
    const { map } = this;
    const view = { center: map.getCenter(), pitch: this.tilt(insets), padding: insets };
    if (this.detail === 'still') {
      map.jumpTo(view);
    } else {
      map.easeTo({ ...view, duration: SHORT_FLIGHT_MS });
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
