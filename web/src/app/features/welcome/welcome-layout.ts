import { Component, inject } from '@angular/core';
import { DEFAULT_CITY } from '../../core/location/cities';
import { AppSettings } from '../../core/settings/app-settings';
import { Logo } from '../../shared/logo/logo';
import { MapStage } from '../../shared/map/map-stage';

/** What a visitor sees first: a city at night, one sentence, and the way in. */
@Component({
  selector: 'app-welcome-layout',
  imports: [Logo],
  template: `
    <header>
      <app-logo />
      <h1>Someone nearby knows.</h1>
      <p>New in town? Ask, and people within {{ radiusKm }}&nbsp;km answer.</p>
    </header>
    <main class="glass"><ng-content /></main>
  `,
  styleUrl: './welcome-layout.scss',
})
export class WelcomeLayout {
  protected readonly radiusKm = inject(AppSettings).value().answerRadiusKm;

  constructor() {
    const stage = inject(MapStage);
    stage.insets.set({ top: 0, right: 0, bottom: 0, left: 0 });
    stage.show({ camera: { kind: 'orbit', center: DEFAULT_CITY }, isArrival: true });
  }
}
