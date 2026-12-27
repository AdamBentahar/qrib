import { Component, DestroyRef, computed, inject, input } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { toApiError } from '../../core/api/api-error';
import { Likes } from '../../core/api/likes';
import { Answer, Question } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { ViewerLocation } from '../../core/location/viewer-location';
import { DistancePlate } from '../../shared/distance-plate/distance-plate';
import { Icon } from '../../shared/icon/icon';
import { LikeButton } from '../../shared/like-button/like-button';
import { LocationDialog } from '../../shared/location/location-dialog';
import { MapComponent } from '../../shared/map/map';
import { MapMarker } from '../../shared/map/map-provider';
import { DistancePipe } from '../../shared/pipes/distance-pipe';
import { TimeAgoPipe } from '../../shared/pipes/time-ago-pipe';
import { AnswerForm } from './answer-form';

/** A question, its answers, and a way to answer for the people close to it. */
@Component({
  selector: 'app-question-page',
  imports: [
    AnswerForm,
    DistancePipe,
    DistancePlate,
    Icon,
    LikeButton,
    LocationDialog,
    MapComponent,
    RouterLink,
    TimeAgoPipe,
  ],
  templateUrl: './question-page.html',
  styleUrl: './question-page.scss',
})
export class QuestionPage {
  private readonly api = inject(QuestionsApi);
  private readonly likes = inject(Likes);
  private readonly destroyRef = inject(DestroyRef);
  private readonly viewer = inject(ViewerLocation);

  /** From the route. */
  readonly id = input.required<string>();

  protected readonly question = rxResource({
    params: () => ({ id: this.id(), position: this.viewer.point() }),
    stream: ({ params }) => this.api.find(params.id, params.position),
  });
  protected readonly answers = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.answers(params),
  });

  protected readonly error = computed(() => {
    const error = this.question.error();
    return error && toApiError(error.cause ?? error);
  });

  protected readonly markers = computed<MapMarker[]>(() => {
    if (!this.question.hasValue()) {
      return [];
    }
    const { id, title, location } = this.question.value();
    const position = this.viewer.point();
    const marker: MapMarker = { id, label: title, kind: 'question', ...location };

    return position
      ? [marker, { id: 'viewer', label: 'You', kind: 'viewer', ...position }]
      : [marker];
  });

  protected toggleLike(question: Question): void {
    this.likes
      .toggle(question)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => this.question.update((current) => current && { ...current, ...state }));
  }

  protected addAnswer(answer: Answer): void {
    this.answers.update((answers = []) => [...answers, answer]);
    this.question.update(
      (current) => current && { ...current, answersCount: current.answersCount + 1 },
    );
  }
}
