import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { toApiError } from '../../core/api/api-error';
import { Likes } from '../../core/api/likes';
import { Answer, Question } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { Auth } from '../../core/auth/auth';
import { ViewerLocation } from '../../core/location/viewer-location';
import { AppSettings } from '../../core/settings/app-settings';
import { Avatar } from '../../shared/avatar/avatar';
import { DistanceChip } from '../../shared/distance/distance-chip';
import { Icon } from '../../shared/icon/icon';
import { LikeButton } from '../../shared/like-button/like-button';
import { Bubble, MapStage } from '../../shared/map/map-stage';
import { toBubble } from '../../shared/map/question-bubble';
import { DistancePipe } from '../../shared/pipes/distance-pipe';
import { OnFootPipe } from '../../shared/pipes/on-foot-pipe';
import { TimeAgoPipe } from '../../shared/pipes/time-ago-pipe';
import { NearbyQuestions } from '../nearby/nearby-questions';
import { AnswerForm } from './answer-form';

/** A question and its answers, as a conversation that the people close to it can join. */
@Component({
  selector: 'app-question-page',
  imports: [
    AnswerForm,
    Avatar,
    DistanceChip,
    DistancePipe,
    Icon,
    LikeButton,
    OnFootPipe,
    RouterLink,
    TimeAgoPipe,
  ],
  templateUrl: './question-page.html',
  styleUrl: './question-page.scss',
})
export class QuestionPage {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly api = inject(QuestionsApi);
  private readonly auth = inject(Auth);
  private readonly likes = inject(Likes);
  /** The list the user may go back to, which has to agree with what they do here. */
  private readonly nearby = inject(NearbyQuestions);
  private readonly stage = inject(MapStage);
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

  constructor() {
    const reachKm = inject(AppSettings).value().answerRadiusKm;

    effect(() => {
      if (!this.question.hasValue()) {
        return;
      }
      const question = this.question.value();
      const user = this.auth.user();
      const position = this.viewer.point();
      // The neighbours stay on the map, and are one tap away.
      const others = this.nearby.feed.questions().filter(({ id }) => id !== question.id);
      const viewer: Bubble[] =
        user && position
          ? [{ id: 'viewer', name: user.name, text: '', kind: 'viewer', ...position }]
          : [];

      this.stage.show({
        camera: { kind: 'place', center: question.location, zoom: 15.8 },
        bubbles: [...viewer, toBubble(question), ...others.map(toBubble)],
        reach: { center: question.location, km: reachKm },
      });
      this.stage.activeId.set(question.id);
    });
    inject(DestroyRef).onDestroy(() => {
      this.stage.activeId.set(null);
      this.stage.announcedId.set(null);
    });
  }

  protected isMine(answer: Answer): boolean {
    return answer.author.id === this.auth.user()?.id;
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
      afterNextRender(
        () =>
          this.host.nativeElement
            .querySelector('.answer:last-of-type')
            ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
        { injector: this.injector },
      );
    } else {
      this.answers.reload();
    }
  }
}
