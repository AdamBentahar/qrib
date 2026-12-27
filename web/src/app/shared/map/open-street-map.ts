import * as Leaflet from 'leaflet';
import { GeoPoint } from '../../core/location/geo-point';
import { FIT_PADDING_PX, MAX_FIT_ZOOM, OpenMap } from './map-provider';
import { MarkerSet } from './marker-set';

const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
/** As in styles/_map.scss. */
const MARKER_SIZE_PX = 22;

const toLatLng = ({ latitude, longitude }: GeoPoint): Leaflet.LatLngTuple => [latitude, longitude];

/** Draws the map with Leaflet and OpenStreetMap, which need no key. */
export const openMap: OpenMap = ({ element, center, zoom, centerOnClick, onMove, onSelect }) => {
  const map = Leaflet.map(element, { center: toLatLng(center), zoom, zoomControl: false });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  if (!Leaflet.Browser.mobile) {
    Leaflet.control.zoom({ position: 'bottomright' }).addTo(map);
  }
  Leaflet.tileLayer(TILES_URL, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map);

  map.on('moveend', () => {
    const { lat, lng } = map.getCenter().wrap();
    onMove({ latitude: lat, longitude: lng });
  });
  if (centerOnClick) {
    map.on('click', ({ latlng }) => map.panTo(latlng));
  }

  const markers = new MarkerSet<Leaflet.Marker>(
    (marker, html) => {
      const isQuestion = marker.kind === 'question';
      const layer = Leaflet.marker(toLatLng(marker), {
        icon: Leaflet.divIcon({ html, className: '', iconSize: [MARKER_SIZE_PX, MARKER_SIZE_PX] }),
        riseOnHover: true,
        keyboard: isQuestion,
        interactive: isQuestion,
      });
      layer.addTo(map);
      if (isQuestion) {
        layer.on('click', () => onSelect(marker.id));
        // Leaflet makes it a button, but only names markers that are images.
        layer.getElement()?.setAttribute('aria-label', marker.label);
      }
      return layer;
    },
    (layer) => layer.remove(),
  );

  const resizes = new ResizeObserver(() => map.invalidateSize());
  resizes.observe(element);

  return Promise.resolve({
    showMarkers: (items) => markers.show(items),
    activate: (id) => markers.activate(id),
    fit: (points) => {
      map.fitBounds(Leaflet.latLngBounds(points.map(toLatLng)), {
        padding: [FIT_PADDING_PX, FIT_PADDING_PX],
        maxZoom: MAX_FIT_ZOOM,
        // Leaflet ignores a move that comes during the animation of another one.
        animate: false,
      });
    },
    moveTo: (point) => map.setView(toLatLng(point)),
    destroy: () => {
      resizes.disconnect();
      map.remove();
    },
  });
};
