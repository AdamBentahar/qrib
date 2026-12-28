import { Component, input, output } from '@angular/core';
import { Avatar } from '../avatar/avatar';
import type { Bubble } from './map-stage';

/** Someone on the map, with what they say. It folds into their portrait when there is no room. */
@Component({
  selector: 'app-map-bubble',
  imports: [Avatar],
  template: `
    @switch (kind()) {
      @case ('question') {
        <button type="button" class="bubble" [attr.aria-label]="text()" (click)="opened.emit()">
          <app-avatar [portrait]="portrait()" />
          <span class="text" dir="auto">{{ text() }}</span>
        </button>
      }
      @case ('scene') {
        <div class="bubble" aria-hidden="true">
          <app-avatar [portrait]="portrait()" />
          @if (text()) {
            <span class="text" dir="auto">{{ text() }}</span>
          }
        </div>
      }
      @default {
        <span class="you" title="You are here"></span>
      }
    }
    @if (announced()) {
      <span class="wave" aria-hidden="true"></span>
      <span class="wave" aria-hidden="true"></span>
    }
  `,
  styleUrl: './map-bubble.scss',
  host: {
    '[class.waiting]': 'waiting()',
    '[class.active]': 'active()',
    '[class.viewer]': "kind() === 'viewer'",
    '[class.scene]': "kind() === 'scene'",
  },
})
export class MapBubble {
  readonly portrait = input.required<number>();
  readonly text = input('');
  readonly kind = input<Bubble['kind']>('question');
  readonly waiting = input(false);
  readonly active = input(false);
  readonly announced = input(false);

  readonly opened = output();
}
