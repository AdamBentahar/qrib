import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { GeoPoint } from '../../core/location/geo-point';
import { Camera, fitMargin, Insets, MAX_FIT_ZOOM, OpenMap } from './map-view';

const ORBIT_ZOOM = 14;

const toLatLng = ({ latitude, longitude }: GeoPoint): google.maps.LatLngLiteral => ({
  lat: latitude,
  lng: longitude,
});

/** Google Maps draws on a canvas, which does not understand CSS variables. */
const colorOf = (element: HTMLElement, token: string): string => {
  // A property that only takes colours resolves light and dark on the way.
  const probe = document.createElement('i');
  probe.style.color = `var(${token})`;
  element.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
};

/** Draws the map with the Google Maps JavaScript API. */
export function googleMaps(key: string): OpenMap {
  setOptions({ key, v: 'weekly' });

  return async ({ element, camera, insets, onMove, onRest, onPick, onTap }) => {
    const [{ Map: GoogleMap, Circle }, { AdvancedMarkerElement }, { LatLngBounds, Point }] =
      await Promise.all([importLibrary('maps'), importLibrary('marker'), importLibrary('core')]);

    const map = new GoogleMap(element, {
      center: toLatLng(camera.kind === 'fit' ? camera.points[0] : camera.center),
      zoom: ORBIT_ZOOM,
      // Advanced markers need a map id. This one is provided by Google for the default style.
      mapId: 'DEMO_MAP_ID',
      colorScheme: google.maps.ColorScheme.FOLLOW_SYSTEM,
      disableDefaultUI: true,
      clickableIcons: false,
      gestureHandling: 'greedy',
    });

    let covered = insets;
    let circle: google.maps.Circle | undefined;

    /**
     * Google only knows the middle of its whole element. This moves a point by as much as the
     * interface shifts the middle of what can be seen, or back with a `sign` of -1.
     */
    const shift = (point: google.maps.LatLng, zoom: number, sign: 1 | -1) => {
      const projection = map.getProjection();
      const world = projection?.fromLatLngToPoint(point);
      if (!projection || !world) {
        return point;
      }
      const scale = 2 ** zoom * 2 * sign;
      return (
        projection.fromPointToLatLng(
          new Point(
            world.x + (covered.left - covered.right) / scale,
            world.y + (covered.top - covered.bottom) / scale,
          ),
        ) ?? point
      );
    };

    const goTo = (center: GeoPoint, zoom: number) => {
      map.setZoom(zoom);
      map.panTo(shift(new google.maps.LatLng(toLatLng(center)), zoom, -1));
    };

    map.addListener('bounds_changed', onMove);
    map.addListener('click', onTap);
    let isMovedByHand = false;
    map.addListener('dragstart', () => (isMovedByHand = true));
    map.addListener('idle', () => {
      onRest();
      const center = map.getCenter();
      if (center && isMovedByHand) {
        isMovedByHand = false;
        const middle = shift(center, map.getZoom() ?? ORBIT_ZOOM, 1);
        onPick({ latitude: middle.lat(), longitude: middle.lng() });
      }
    });

    let last: Camera | undefined;
    const look = (next: Camera, nextInsets: Insets) => {
      if (next.kind === 'orbit' && next.isPaused) {
        return;
      }
      const center = map.getCenter();
      if (next.kind === 'place' && JSON.stringify(next) === JSON.stringify(last) && center) {
        // Only the interface has changed. What is in the middle stays there.
        const zoom = map.getZoom() ?? next.zoom;
        const middle = shift(center, zoom, 1);
        covered = nextInsets;
        map.panTo(shift(middle, zoom, -1));
        return;
      }
      last = next;
      covered = nextInsets;
      if (next.kind === 'fit') {
        const bounds = new LatLngBounds();
        next.points.forEach((point) => bounds.extend(toLatLng(point)));
        const margin = fitMargin(element.clientWidth - covered.left - covered.right);
        map.setOptions({ maxZoom: MAX_FIT_ZOOM });
        map.fitBounds(bounds, {
          top: covered.top + margin.top,
          right: covered.right + margin.right,
          bottom: covered.bottom + margin.bottom,
          left: covered.left + margin.left,
        });
        google.maps.event.addListenerOnce(map, 'idle', () => map.setOptions({ maxZoom: null }));
      } else {
        goTo(next.center, next.kind === 'place' ? next.zoom : ORBIT_ZOOM);
      }
    };

    google.maps.event.addListenerOnce(map, 'projection_changed', () => look(camera, covered));

    return {
      pin: (content, at) => {
        const marker = new AdvancedMarkerElement({ map, content, position: toLatLng(at) });
        return {
          raise: (level) => (marker.zIndex = level),
          remove: () => {
            try {
              marker.map = null;
            } catch {
              // Google breaks its own map when it refuses a key, and its markers with it.
              marker.remove();
            }
          },
        };
      },
      look,
      showReach: (reach) => {
        circle?.setMap(null);
        circle = reach
          ? new Circle({
              map,
              center: toLatLng(reach.center),
              radius: reach.km * 1_000,
              clickable: false,
              fillColor: colorOf(element, '--qrib-accent'),
              fillOpacity: 0.05,
              strokeColor: colorOf(element, '--qrib-accent'),
              strokeOpacity: 0.5,
              strokeWeight: 2,
            })
          : undefined;
      },
      // Google does not let an open map change its colours.
      setMood: () => undefined,
      // Google adapts its map to the device by itself.
      setDetail: () => undefined,
      setTouchable: (isTouchable) =>
        map.setOptions({ gestureHandling: isTouchable ? 'greedy' : 'none' }),
      // This would need Google's geocoder, and its bill.
      nameOf: () => null,
      destroy: () => {
        google.maps.event.clearInstanceListeners(map);
        // It leaves its styles on the element, which the next map would inherit.
        element.removeAttribute('style');
        element.replaceChildren();
      },
    };
  };
}
