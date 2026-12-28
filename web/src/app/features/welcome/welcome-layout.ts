import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { fromEvent, map, startWith } from 'rxjs';
import { DEFAULT_CITY } from '../../core/location/cities';
import { AppSettings } from '../../core/settings/app-settings';
import { Logo } from '../../shared/logo/logo';
import { MapStage } from '../../shared/map/map-stage';
import { CityTalk } from './city-talk';

/** What a visitor sees first: a city at night, people who help each other in it, and the way in. */
@Component({
  selector: 'app-welcome-layout',
  imports: [CityTalk, Logo],
  template: `
    <div class="pitch">
      <app-logo />
      <h1>Someone nearby knows.</h1>
      <p>New in town? Ask, and people within {{ radiusKm }}&nbsp;km answer.</p>
      <app-city-talk />
    </div>
    <main #door class="door"><ng-content /></main>
  `,
  styleUrl: './welcome-layout.scss',
})
export class WelcomeLayout {
  private readonly door = viewChild.required<ElementRef<HTMLElement>>('door');
  private readonly width = toSignal(
    fromEvent(window, 'resize').pipe(
      startWith(null),
      map(() => innerWidth),
    ),
    { requireSync: true },
  );

  protected readonly radiusKm = inject(AppSettings).value().answerRadiusKm;

  constructor() {
    const stage = inject(MapStage);
    stage.show({
      camera: { kind: 'orbit', center: DEFAULT_CITY },
      mood: 'night',
    });
    effect(() => {
      const { left, top } = this.door().nativeElement.getBoundingClientRect();
      const isWide = this.width() >= 992;
      stage.insets.set({
        top: 0,
        left: 0,
        right: isWide ? innerWidth - left : 0,
        bottom: isWide ? 0 : Math.max(0, innerHeight - top),
      });
    });
  }
}
