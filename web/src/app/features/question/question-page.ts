import { Component, computed, inject, input, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { toApiError } from '../../core/api/api-error';
import { Likes } from '../../core/api/likes';
import { Answer, Question } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { ViewerLocation } from '../../core/location/viewer-location';
import { AppSettings } from '../../core/settings/app-settings';
import { AnswerRange } from '../../shared/answer-range/answer-range';
import { Avatar } from '../../shared/avatar/avatar';
import { DistancePlate } from '../../shared/distance-plate/distance-plate';
import { Icon } from '../../shared/icon/icon';
import { LikeButton } from '../../shared/like-button/like-button';
import { LocationDialog } from '../../shared/location/location-dialog';
import { MapComponent } from '../../shared/map/map';
import { MapMarker, Reach } from '../../shared/map/map-provider';
import { DistancePipe } from '../../shared/pipes/distance-pipe';
import { OnFootPipe } from '../../shared/pipes/on-foot-pipe';
import { TimeAgoPipe } from '../../shared/pipes/time-ago-pipe';
import { NearbyQuestions } from '../nearby/nearby-questions';
import { AnswerForm } from './answer-form';

/** A question, its answers, and a way to answer for the people close to it. */
@Component({
  selector: 'app-question-page',
  imports: [
    AnswerForm,
    AnswerRange,
    Avatar,
    DistancePipe,
    DistancePlate,
    Icon,
    LikeButton,
    LocationDialog,
    MapComponent,
    OnFootPipe,
    RouterLink,
    TimeAgoPipe,
  ],
  templateUrl: './question-page.html',
  styleUrl: './question-page.scss',
})
export class QuestionPage {
  private readonly api = inject(QuestionsApi);
  private readonly likes = inject(Likes);
  /** The list the user may go back to, which has to agree with what they do here. */
  private readonly nearby = inject(NearbyQuestions);
  private readonly viewer = inject(ViewerLocation);
  private readonly distance = new DistancePipe();
  private readonly answerForm = viewChild(AnswerForm);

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

  protected readonly radiusKm = inject(AppSettings).value().answerRadiusKm;
  protected readonly markers = computed<MapMarker[]>(() => {
    if (!this.question.hasValue()) {
      return [];
    }
    const { id, title, location, distanceM, answersCount } = this.question.value();
    const position = this.viewer.point();
    const marker: MapMarker = {
      id,
      label: title,
      tag: distanceM === null ? '' : this.distance.transform(distanceM),
      kind: 'question',
      isWaiting: answersCount === 0,
      ...location,
    };

    return position
      ? [marker, { id: 'viewer', label: '', tag: 'You', kind: 'viewer', ...position }]
      : [marker];
  });

  /** Who can answer: everyone inside this circle, drawn around the question. */
  protected readonly reach = computed<Reach | null>(() =>
    this.question.hasValue() ? { center: this.question.value().location, km: this.radiusKm } : null,
  );

  protected writeAnswer(): void {
    this.answerForm()?.focus();
  }

  protected toggleLike(question: Question): void {
    this.likes.toggle(question).subscribe((state) => {
      this.question.update((current) => current && { ...current, ...state });
      this.nearby.feed.update(question.id, state);
    });
  }

  protected addAnswer(question: Question, answer: Answer): void {
    const answersCount = question.answersCount + 1;
    this.question.update((current) => current && { ...current, answersCount });
    this.nearby.feed.update(question.id, { answersCount });

    if (this.answers.hasValue()) {
      this.answers.update((answers = []) => [...answers, answer]);
    } else {
      this.answers.reload();
    }
  }
}
