import { Injectable, inject, signal } from '@angular/core';
import { QuestionFeed } from '../../core/api/question-feed';
import { QuestionsApi } from '../../core/api/questions-api';
import { GeoPoint } from '../../core/location/geo-point';

export const RADII = [
  { label: '1 km', km: 1 },
  { label: '5 km', km: 5 },
  { label: '25 km', km: 25 },
  { label: 'Everywhere', km: null },
] as const;

export type Radius = (typeof RADII)[number];

/** What the nearby page shows. It outlives the page, so that going back to it finds it as it was. */
@Injectable({ providedIn: 'root' })
export class NearbyQuestions {
  private readonly api = inject(QuestionsApi);
  private shown = '';

  readonly feed = new QuestionFeed();
  readonly radius = signal<Radius>(RADII[2]);
  /** On a phone, the list and the map take turns. */
  readonly view = signal<'list' | 'map'>('list');

  /** Loads the questions around a position. With `keep`, does nothing if they already are there. */
  show(userId: string, position: GeoPoint, { keep }: { keep: boolean }): void {
    const { km } = this.radius();
    const wanted = JSON.stringify([userId, position, km]);
    if (keep && wanted === this.shown) {
      return;
    }
    this.shown = wanted;
    this.feed.open((page) => this.api.nearby(position, km, page));
  }
}
