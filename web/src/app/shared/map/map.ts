import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DEFAULT_CITY } from '../../core/location/cities';
import { GeoPoint, isSamePoint, pointAt } from '../../core/location/geo-point';
import { MapLoader } from './map-loader';
import { MapMarker, MapView, Reach } from './map-provider';

/**
 * A map that shows markers. It frames them all whenever they change, or follows `center` when
 * one is given.
 */
@Component({
  selector: 'app-map',
  template: `<div
    #canvas
    class="h-100 w-100"
    role="application"
    [attr.aria-label]="label()"
  ></div>`,
  // Isolated, so that the z-indexes of the map stay below the page's own.
  styles: `
    :host {
      display: block;
      isolation: isolate;
    }
  `,
})
export class MapComponent {
  private readonly loader = inject(MapLoader);
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  private readonly view = signal<MapView | null>(null);
  /** False while the map is hidden, behind the list on a phone for example. */
  private readonly visible = signal(false);
  /** Stays true once the map has been shown. Before that, there is nothing worth downloading. */
  private readonly seen = linkedSignal<boolean, boolean>({
    source: this.visible,
    computation: (visible, previous) => visible || (previous?.value ?? false),
  });
  private lastMove: GeoPoint | null = null;

  readonly label = input('Map');
  readonly zoom = input(13);
  readonly markers = input<readonly MapMarker[]>([]);
  readonly activeId = input<string | null>(null);
  readonly center = input<GeoPoint | null>(null);
  /** Draws how far people can answer. */
  readonly reach = input<Reach | null>(null);

  readonly centerMoved = output<GeoPoint>();
  readonly markerSelected = output<string>();

  /** Where the markers are, compared by value: a new title must not move the map. */
  private readonly frame = computed(
    () => this.markers().map(({ latitude, longitude }) => ({ latitude, longitude })),
    { equal: (a, b) => a.length === b.length && a.every((point, i) => isSamePoint(point, b[i])) },
  );

  /** Names the edge of the reach at its four ends, so that it explains itself wherever it shows. */
  private readonly limits = computed<MapMarker[]>(() => {
    const reach = this.reach();
    if (!reach) {
      return [];
    }
    return [0, 90, 180, 270].map((bearing) => ({
      id: `limit-${bearing}`,
      label: '',
      tag: `${reach.km} km: answers stop here`,
      kind: 'limit',
      ...pointAt(reach.center, bearing, reach.km * 1_000),
    }));
  });

  constructor() {
    this.trackVisibility();

    effect((onCleanup) => {
      this.loader.provider();
      if (!this.seen()) {
        return;
      }
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
        this.close();
      });
      void untracked(() => this.open(() => cancelled));
    });
    effect(() => this.view()?.showMarkers([...this.markers(), ...this.limits()]));
    effect(() => this.view()?.showReach(this.reach()));
    effect(() => {
      this.markers();
      this.view()?.activate(this.activeId());
    });
    effect(() => {
      const view = this.view();
      const center = this.center();
      if (!this.visible()) {
        return;
      }
      if (center) {
        this.follow(view, center);
      } else if (this.frame().length > 0) {
        view?.fit(this.frame());
      }
    });
  }

  private trackVisibility(): void {
    const sizes = new ResizeObserver(([{ contentRect }]) =>
      this.visible.set(contentRect.width > 0),
    );

    afterNextRender(() => sizes.observe(this.canvas().nativeElement));
    inject(DestroyRef).onDestroy(() => sizes.disconnect());
  }

  private async open(isCancelled: () => boolean): Promise<void> {
    try {
      const openMap = await this.loader.load();
      if (isCancelled()) {
        return;
      }
      const view = await openMap({
        element: this.canvas().nativeElement,
        center: this.center() ?? this.markers()[0] ?? DEFAULT_CITY,
        zoom: this.zoom(),
        centerOnClick: this.center() !== null,
        onMove: (center) => {
          this.lastMove = center;
          this.centerMoved.emit(center);
        },
        onSelect: (id) => this.markerSelected.emit(id),
      });
      if (isCancelled()) {
        view.destroy();
      } else {
        this.view.set(view);
      }
    } catch {
      if (!isCancelled() && this.loader.provider() === 'google') {
        this.loader.fallBack();
      }
    }
  }

  private close(): void {
    this.view()?.destroy();
    this.view.set(null);
  }

  /** Ignores the centres that come back from the map itself, or it would chase its own tail. */
  private follow(view: MapView | null, center: GeoPoint): void {
    if (!this.lastMove || !isSamePoint(this.lastMove, center)) {
      view?.moveTo(center);
    }
  }
}
