import { Injectable, inject } from '@angular/core';
import { QuestionFeed } from '../../core/api/question-feed';
import { QuestionsApi } from '../../core/api/questions-api';
import { GeoPoint } from '../../core/location/geo-point';

/** What the favorites page shows. It outlives the page, which then opens with it. */
@Injectable({ providedIn: 'root' })
export class FavoriteQuestions {
  private readonly api = inject(QuestionsApi);

  readonly feed = new QuestionFeed();

  show(userId: string, position: GeoPoint | null): void {
    this.feed.show(JSON.stringify([userId, position]), (page) =>
      this.api.favorites(position, page),
    );
  }
}
