import { Map as MapLibre, Marker, setWorkerUrl } from 'maplibre-gl';
import type { GeoJSONSource } from 'maplibre-gl';
import type { Detail } from '../../core/device/detail';
import { GeoPoint, pointAt } from '../../core/location/geo-point';
import { watchFrames } from './frame-watch';
import { BUILDINGS, REACH_SOURCE, mapStyle, repaint, skyFor } from './map-style';
import { Camera, MapView, OpenMap, Reach } from './map-view';
import { ORBIT_ZOOM, Pilot, toLngLat } from './pilot';
import { nearestName } from './place-names';

/** Each pixel costs time, and more than two for each point can hardly be seen. */
const SHARPNESS: Record<Detail, number> = { full: 2, light: 1.5, still: 1 };
/** What browsers call the graphics chip of a computer that has none. */
const NO_CHIP = /swiftshader|llvmpipe|softpipe|basic render/i;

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

  if (detail !== 'still' && hasNoChip()) {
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
      return {
        raise: (level) => (pinned.style.zIndex = String(level)),
        remove: () => marker.remove(),
      };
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

function centerOf(camera: Camera): GeoPoint {
  return camera.kind === 'fit' ? camera.points[0] : camera.center;
}

function circle({ center, km }: Reach): [number, number][] {
  return Array.from({ length: 97 }, (_, index) => {
    const { latitude, longitude } = pointAt(center, (index * 360) / 96, km * 1_000);
    return [longitude, latitude];
  });
}
