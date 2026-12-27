import { Component, computed, inject, input } from '@angular/core';
import { GeoPoint, bearingBetween, compassPoint } from '../../core/location/geo-point';
import { ViewerLocation } from '../../core/location/viewer-location';
import { Icon } from '../icon/icon';
import { DistancePipe } from '../pipes/distance-pipe';

/** Below this, the direction says more about GPS noise than about where to go. */
const HERE_M = 25;

/** A street plate that tells how far a place is, and points at it. North is up, as on the map. */
@Component({
  selector: 'app-distance-plate',
  imports: [Icon],
  templateUrl: './distance-plate.html',
  styleUrl: './distance-plate.scss',
})
export class DistancePlate {
  private readonly viewer = inject(ViewerLocation);
  private readonly distance = new DistancePipe();

  readonly distanceM = input.required<number | null>();
  readonly location = input.required<GeoPoint>();

  protected readonly bearing = computed(() => {
    const from = this.viewer.point();
    const distance = this.distanceM();
    if (!from || distance === null || distance <= HERE_M) {
      return null;
    }
    const degrees = bearingBetween(from, this.location());
    return { degrees, direction: compassPoint(degrees) };
  });
  protected readonly label = computed(() => {
    const distance = this.distanceM();
    if (distance === null) {
      return null;
    }
    return distance <= HERE_M ? 'Here' : this.distance.transform(distance);
  });
}
