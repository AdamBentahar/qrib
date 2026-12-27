import { Component, inject, output, signal } from '@angular/core';
import { CITIES, City } from '../../core/location/cities';
import { ViewerLocation } from '../../core/location/viewer-location';
import { LocateButton } from '../../shared/location/locate-button';
import { StreetScene } from '../../shared/street-scene/street-scene';

/** Asks for a location before anything can be sorted by distance, and says why. */
@Component({
  selector: 'app-location-prompt',
  imports: [LocateButton, StreetScene],
  templateUrl: './location-prompt.html',
  styleUrl: './location-prompt.scss',
})
export class LocationPrompt {
  private readonly viewer = inject(ViewerLocation);

  readonly mapRequested = output();

  protected readonly cities = CITIES;
  protected readonly problem = signal('');

  protected choose({ name, latitude, longitude }: City): void {
    this.viewer.choose({ latitude, longitude, label: name });
  }
}
