import { MapMarker } from './map-provider';

interface Entry<T> {
  element: HTMLElement;
  marker: T;
}

/**
 * Keeps the markers on a map in step with the data, touching only what changed. Both map
 * providers draw the same elements (see styles/_map.scss) and differ in how they place them.
 */
export class MarkerSet<T> {
  private readonly entries = new Map<string, Entry<T>>();

  constructor(
    private readonly add: (marker: MapMarker, element: HTMLElement) => T,
    private readonly remove: (marker: T) => void,
  ) {}

  show(markers: readonly MapMarker[]): void {
    const wanted = new Map(markers.map((marker) => [keyOf(marker), marker]));

    for (const [key, { marker }] of this.entries) {
      if (!wanted.has(key)) {
        this.remove(marker);
        this.entries.delete(key);
      }
    }
    for (const [key, marker] of wanted) {
      if (!this.entries.has(key)) {
        const element = createElement(marker);
        this.entries.set(key, { element, marker: this.add(marker, element) });
      }
    }
  }

  activate(markerId: string | null): void {
    for (const { element } of this.entries.values()) {
      element.classList.toggle('is-active', element.dataset['id'] === markerId);
    }
  }
}

/** What assistive technology calls a marker: what it shows, all of it. */
export function nameOf({ tag, label }: MapMarker): string {
  return `${tag} ${label}`.trim();
}

function keyOf({ id, latitude, longitude, label, tag, isWaiting }: MapMarker): string {
  return [id, latitude, longitude, label, tag, isWaiting].join('|');
}

function createElement({ id, kind, label, tag, isWaiting }: MapMarker): HTMLElement {
  const text = document.createElement('span');
  text.className = 'map-marker__label';
  text.dir = 'auto';
  text.textContent = label;

  const plate = document.createElement('span');
  plate.className = 'map-marker__tag';
  plate.append(tag, ' ', text);

  const element = document.createElement('div');
  element.className = `map-marker map-marker--${kind}`;
  element.classList.toggle('map-marker--waiting', isWaiting ?? false);
  element.dataset['id'] = id;
  element.append(plate);
  return element;
}
