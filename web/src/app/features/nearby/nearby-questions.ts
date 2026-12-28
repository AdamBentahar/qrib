import { Injectable, inject, signal } from '@angular/core';
import { QuestionFeed } from '../../core/api/question-feed';
import { QuestionsApi } from '../../core/api/questions-api';
import { GeoPoint } from '../../core/location/geo-point';

export const RADII = [
  { label: 'Within 1 km', km: 1 },
  { label: 'Within 5 km', km: 5 },
  { label: 'Within 25 km', km: 25 },
  { label: 'Everywhere', km: null },
] as const;

export type Radius = (typeof RADII)[number];

const DEFAULT_RADIUS: Radius = RADII[2];

/** What the nearby page shows. It outlives the page, so that going back to it finds it as it was. */
@Injectable({ providedIn: 'root' })
export class NearbyQuestions {
  private readonly api = inject(QuestionsApi);
  private shown = '';
  private shownAround = '';

  readonly feed = new QuestionFeed();
  readonly radius = signal<Radius>(DEFAULT_RADIUS);
  /** Whether someone chose how far to look. Until then, the app may look further by itself. */
  private isChosen = false;

  lookWithin(radius: Radius): void {
    this.isChosen = true;
    this.radius.set(radius);
  }

  /** An empty list helps nobody: goes for all of the questions when there are none around. */
  widenIfEmpty(): void {
    if (!this.isChosen && this.feed.isEmpty() && this.radius().km !== null) {
      this.radius.set(RADII[3]);
    }
  }

  /** Loads the questions around a position. With `keep`, does nothing if they already are there. */
  show(userId: string, position: GeoPoint, { keep }: { keep: boolean }): void {
    const around = JSON.stringify(position);
    if (!this.isChosen && around !== this.shownAround) {
      // Another place is another chance to find something near.
      this.radius.set(DEFAULT_RADIUS);
    }
    this.shownAround = around;

    const { km } = this.radius();
    const wanted = JSON.stringify([userId, position, km]);
    if (keep && wanted === this.shown) {
      return;
    }
    this.shown = wanted;
    this.feed.open((page) => this.api.nearby(position, km, page));
  }
}
