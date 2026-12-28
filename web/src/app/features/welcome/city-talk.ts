import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Face } from '../../shared/face/face';

/** Examples of what people ask each other, in the languages they do it in. */
const TALKS = [
  {
    asker: 'Amine',
    question: 'Where can I print two pages?',
    helper: 'Sara',
    answer: 'Behind the station, open until 8.',
  },
  {
    asker: 'Youssef',
    question: 'شكون كيعرف شي خياط مزيان هنا؟',
    helper: 'Nora',
    answer: 'كاين واحد مورا الجامع، خدمتو مزيانة.',
  },
  {
    asker: 'Lina',
    question: 'Un café calme avec du wifi ?',
    helper: 'Mehdi',
    answer: "Monte à l'étage au coin de la rue.",
  },
];
const TURN_MS = 5_500;

/** People who help each other, one conversation after the other. An illustration, nothing to use. */
@Component({
  selector: 'app-city-talk',
  imports: [Face],
  template: `
    @for (talk of [talks[turn()]]; track talk.asker) {
      <div class="line">
        <app-face [name]="talk.asker" />
        <p dir="auto">{{ talk.question }}</p>
      </div>
      <div class="line answer">
        <app-face [name]="talk.helper" />
        <p dir="auto">{{ talk.answer }}</p>
      </div>
    }
  `,
  styleUrl: './city-talk.scss',
  host: { 'aria-hidden': 'true' },
})
export class CityTalk {
  protected readonly talks = TALKS;
  protected readonly turn = signal(0);

  constructor() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setInterval(() => this.turn.update((turn) => (turn + 1) % TALKS.length), TURN_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
