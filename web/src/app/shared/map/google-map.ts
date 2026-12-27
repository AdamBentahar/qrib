import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { GeoPoint } from '../../core/location/geo-point';
import { FIT_PADDING_PX, MAX_FIT_ZOOM, OpenMap, markAsFar } from './map-provider';
import { MarkerSet, nameOf } from './marker-set';

const toLatLng = ({ latitude, longitude }: GeoPoint): google.maps.LatLngLiteral => ({
  lat: latitude,
  lng: longitude,
});

/** Google Maps draws on a canvas, which does not understand CSS variables. */
const colorOf = (element: HTMLElement, token: string): string =>
  getComputedStyle(element).getPropertyValue(token).trim();

/** Draws the map with the Google Maps JavaScript API. */
export function googleMaps(key: string): OpenMap {
  setOptions({ key, v: 'weekly' });

  return async ({ element, center, zoom, centerOnClick, onMove, onSelect }) => {
    const [{ Map: GoogleMap, Circle }, { AdvancedMarkerElement }, { LatLngBounds }] =
      await Promise.all([importLibrary('maps'), importLibrary('marker'), importLibrary('core')]);

    const map = new GoogleMap(element, {
      center: toLatLng(center),
      zoom,
      // Advanced markers need a map id. This one is provided by Google for the default style.
      mapId: 'DEMO_MAP_ID',
      disableDefaultUI: true,
      zoomControl: true,
      clickableIcons: false,
      gestureHandling: 'greedy',
    });

    map.addListener('idle', () => {
      const position = map.getCenter();
      if (position) {
        onMove({ latitude: position.lat(), longitude: position.lng() });
      }
    });
    const onZoom = () => markAsFar(element, map.getZoom() ?? zoom);
    map.addListener('zoom_changed', onZoom);
    onZoom();
    map.addListener('click', ({ latLng }: google.maps.MapMouseEvent) => {
      if (latLng && centerOnClick) {
        map.panTo(latLng);
      }
    });

    const markers = new MarkerSet<google.maps.marker.AdvancedMarkerElement>(
      (marker, content) => {
        const isQuestion = marker.kind === 'question';
        const layer = new AdvancedMarkerElement({
          map,
          content,
          position: toLatLng(marker),
          title: nameOf(marker),
          // Centres the marker on its point. By default it would stand on top of it.
          anchorLeft: '-50%',
          anchorTop: '-50%',
          gmpClickable: isQuestion,
        });
        if (isQuestion) {
          layer.addEventListener('gmp-click', () => onSelect(marker.id));
        }
        return layer;
      },
      (layer) => (layer.map = null),
    );

    let circle: google.maps.Circle | undefined;

    return {
      showMarkers: (items) => markers.show(items),
      activate: (id) => markers.activate(id),
      showReach: (reach) => {
        circle?.setMap(null);
        circle =
          reach === null
            ? undefined
            : new Circle({
                map,
                center: toLatLng(reach.center),
                radius: reach.km * 1_000,
                clickable: false,
                fillOpacity: 0,
                strokeColor: colorOf(element, '--qrib-palm'),
                strokeWeight: 4,
              });
      },
      fit: (points) => {
        const bounds = new LatLngBounds();
        points.forEach((point) => bounds.extend(toLatLng(point)));
        map.setOptions({ maxZoom: MAX_FIT_ZOOM });
        map.fitBounds(bounds, FIT_PADDING_PX);
        google.maps.event.addListenerOnce(map, 'idle', () => map.setOptions({ maxZoom: null }));
      },
      moveTo: (point) => map.panTo(toLatLng(point)),
      destroy: () => {
        markers.show([]);
        google.maps.event.clearInstanceListeners(map);
        element.replaceChildren();
      },
    };
  };
}
