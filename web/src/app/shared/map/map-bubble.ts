import { Component, input, output } from '@angular/core';
import { Face } from '../face/face';
import type { Bubble } from './map-stage';

/** Someone on the map, with what they ask. It folds into their face when there is no room. */
@Component({
  selector: 'app-map-bubble',
  imports: [Face],
  template: `
    @if (kind() === 'question') {
      <button type="button" class="bubble" [attr.aria-label]="text()" (click)="opened.emit()">
        <app-face [name]="name()" />
        <span class="text" dir="auto">{{ text() }}</span>
      </button>
    } @else {
      <span class="radar" aria-hidden="true"></span>
      <span class="you" title="You are here"><app-face [name]="name()" /></span>
    }
    @if (announced()) {
      <span class="wave" aria-hidden="true"></span>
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
