import { Component, input, model, signal } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { GeoPoint } from '../../core/location/geo-point';
import { Icon } from '../icon/icon';
import { MapComponent } from '../map/map';
import { LocateButton } from './locate-button';

/** Picks a point by moving the map under a fixed pin, with a finger, a mouse or the arrow keys. */
@Component({
  selector: 'app-location-picker',
  imports: [Icon, LocateButton, MapComponent],
  template: `
    <div class="frame">
      <app-map
        class="h-100"
        [label]="label()"
        [center]="value()"
        [zoom]="15"
        (centerMoved)="value.set($event)"
      />
      <app-icon class="pin" name="pin" />
      <app-locate-button
        class="locate"
        look="btn-light border"
        (located)="moveTo($event)"
        (problem)="problem.set($event)"
      />
    </div>
    <p class="form-text mb-0" role="status">
      {{ problem() || hint() }}
    </p>
  `,
  styleUrl: './location-picker.scss',
})
export class LocationPicker implements FormValueControl<GeoPoint> {
  readonly value = model.required<GeoPoint>();
  readonly label = input('Map to choose a location');
  readonly hint = input('Move the map to put the pin on the right spot.');

  protected readonly problem = signal('');

  protected moveTo({ latitude, longitude }: GeoPoint): void {
    this.value.set({ latitude, longitude });
  }
}
