import { Component, computed, inject, input } from '@angular/core';
import { GeoPoint, bearingBetween, compassPoint } from '../../core/location/geo-point';
import { ViewerLocation } from '../../core/location/viewer-location';
import { Icon } from '../icon/icon';
import { DistancePipe } from '../pipes/distance-pipe';

/** Closer than this, a direction means nothing. */
const HERE_M = 25;

/** How far something is, with an arrow that points the way. Empty while that is unknown. */
@Component({
  selector: 'app-distance-chip',
  imports: [DistancePipe, Icon],
  template: `
    @if (distanceM(); as metres) {
      @if (metres >= hereM) {
        <app-icon name="direction" [filled]="true" [style.rotate.deg]="bearing()" />
        {{ metres | distance }}
        <span class="visually-hidden">to the {{ direction() }}</span>
      } @else {
        <app-icon name="pin" /> Here
      }
    } @else if (distanceM() === 0) {
      <app-icon name="pin" /> Here
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      align-items: center;
      padding: 0.3125rem 0.75rem 0.3125rem 0.5rem;
      border-radius: 50rem;
      background: var(--qrib-cobalt-tint);
      color: var(--qrib-cobalt-deep);
      font-size: 0.9375rem;
      font-weight: 650;
      gap: 0.25rem;
      line-height: 1.4;
      white-space: nowrap;
    }

    :host(:empty) {
      display: none;
    }

    app-icon {
      font-size: 1em;
    }
  `,
})
export class DistanceChip {
  private readonly viewer = inject(ViewerLocation);

  readonly distanceM = input.required<number | null>();
  readonly location = input.required<GeoPoint>();

  protected readonly hereM = HERE_M;
  protected readonly bearing = computed(() => {
    const position = this.viewer.point();
    return position ? bearingBetween(position, this.location()) : 0;
  });
  protected readonly direction = computed(() => compassPoint(this.bearing()));
}
