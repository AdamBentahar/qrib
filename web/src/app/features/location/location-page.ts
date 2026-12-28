import { Component, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth/auth';
import { CITIES, City, DEFAULT_CITY } from '../../core/location/cities';
import { GeoPoint } from '../../core/location/geo-point';
import { ViewerLocation } from '../../core/location/viewer-location';
import { LocateButton } from '../../shared/location/locate-button';
import { Icon } from '../../shared/icon/icon';
import { MapStage } from '../../shared/map/map-stage';

/** Asks where the user is: from their device, in a city, or under the pin on the map. */
@Component({
  selector: 'app-location-page',
  imports: [Icon, LocateButton],
  templateUrl: './location-page.html',
  styleUrl: './location-page.scss',
})
export class LocationPage {
  private readonly router = inject(Router);
  private readonly stage = inject(MapStage);
  private readonly viewer = inject(ViewerLocation);
  private readonly auth = inject(Auth);

  /** From the query string: the page that needed to know. */
  readonly returnTo = input('/');

  protected readonly cities = CITIES;
  protected readonly problem = signal('');
  /** The city under the pointer. The map goes there to have a look. */
  private readonly preview = signal<GeoPoint | null>(null);
  private readonly start = this.viewer.point() ?? DEFAULT_CITY;

  constructor() {
    void this.locateByItself();
    this.stage.picked.set(null);
    effect(() =>
      this.stage.show({
        camera: { kind: 'place', center: pointOf(this.preview() ?? this.start), zoom: 13.5 },
        picking: { portrait: this.auth.user()?.portrait ?? 0, text: '', kind: 'viewer' },
      }),
    );
  }

  /** Whoever said yes before, and has no place yet, does not have to say it again. */
  private async locateByItself(): Promise<void> {
    if (!this.viewer.place() && (await this.viewer.isAllowed())) {
      try {
        await this.viewer.detect();
        this.leave();
      } catch {
        // The page is there to choose a place by hand.
      }
    }
  }

  protected look(city: City): void {
    this.stage.picked.set(null);
    this.preview.set(city);
  }

  protected chooseCity({ name, ...point }: City): void {
    this.viewer.choose({ ...point, label: name });
    this.leave();
  }

  protected choosePin(): void {
    const point = this.stage.picked() ?? pointOf(this.preview() ?? this.start);
    this.viewer.choose({ ...point, label: 'your pin' });
    this.leave();
  }

  protected leave(): void {
    void this.router.navigateByUrl(this.returnTo() || '/');
  }
}

function pointOf({ latitude, longitude }: GeoPoint): GeoPoint {
  return { latitude, longitude };
}
