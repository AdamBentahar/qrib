import { Component, input, output } from '@angular/core';
import { Avatar } from '../avatar/avatar';
import type { Bubble } from './map-stage';

/** Someone on the map, with what they ask. It folds into their initial when there is no room. */
@Component({
  selector: 'app-map-bubble',
  imports: [Avatar],
  template: `
    @if (kind() === 'question') {
      <button type="button" class="bubble" [attr.aria-label]="text()" (click)="opened.emit()">
        <app-avatar [name]="name()" />
        <span class="text" dir="auto">{{ text() }}</span>
      </button>
    } @else {
      <span class="you" title="You are here"></span>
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
  },
})
export class MapBubble {
  readonly name = input.required<string>();
  readonly text = input('');
  readonly kind = input<Bubble['kind']>('question');
  readonly waiting = input(false);
  readonly active = input(false);
  readonly announced = input(false);

  readonly opened = output();
}
