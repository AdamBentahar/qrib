import { Component, inject } from '@angular/core';
import { AppSettings } from '../../core/settings/app-settings';
import { Icon } from '../../shared/icon/icon';
import { StreetScene } from '../../shared/street-scene/street-scene';

/** What a visitor sees first: what Qrib does, on a plate, and a door to come in through. */
@Component({
  selector: 'app-welcome-layout',
  imports: [Icon, StreetScene],
  templateUrl: './welcome-layout.html',
  styleUrl: './welcome-layout.scss',
})
export class WelcomeLayout {
  protected readonly radiusKm = inject(AppSettings).value().answerRadiusKm;
}
