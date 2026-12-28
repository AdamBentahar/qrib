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
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  EMPTY,
  Observable,
  catchError,
  concat,
  filter,
  interval,
  map,
  of,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { toApiError } from '../../core/api/api-error';
import { Conversations } from '../../core/api/conversations';
import { Likes } from '../../core/api/likes';
import { Answer, Question } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { Auth } from '../../core/auth/auth';
import { GeoPoint } from '../../core/location/geo-point';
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

/** How often to look for new answers. Someone who has just asked is waiting for them. */
const REFRESH_MS = 8_000;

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
  private readonly conversations = inject(Conversations);
  private readonly likes = inject(Likes);
  /** The list the user may go back to, which has to agree with what they do here. */
  private readonly nearby = inject(NearbyQuestions);
  private readonly stage = inject(MapStage);
  private readonly viewer = inject(ViewerLocation);

  /** From the route. */
  readonly id = input.required<string>();

  protected readonly question = rxResource({
    params: () => ({ id: this.id(), position: this.viewer.point() }),
    stream: ({ params }) => this.openQuestion(params.id, params.position),
  });
  protected readonly answers = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.openAnswers(params),
  });

  /** Back to the list they came from. */
  protected readonly back =
    inject(Router).currentNavigation()?.previousNavigation?.finalUrl?.toString() === '/favorites'
      ? { url: '/favorites', label: 'Favorites' }
      : { url: '/', label: 'Nearby' };

  /** Whose answer weighs more: the one closest to the place, if one of them is. */
  protected readonly closestId = computed(() => {
    const answers = this.answers.hasValue() ? this.answers.value() : [];
    const nearest = Math.min(...answers.map(({ distanceM }) => distanceM));
    const closest = answers.filter(({ distanceM }) => distanceM === nearest);
    return answers.length > 1 && closest.length === 1 ? closest[0].id : null;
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
          ? [{ id: 'viewer', portrait: user.portrait, text: '', kind: 'viewer', ...position }]
          : [];

      this.stage.show({
        camera: { kind: 'place', center: question.location, zoom: 15.8 },
        bubbles: [...viewer, toBubble(question), ...others.map(toBubble)],
        reach: { center: question.location, km: reachKm },
      });
      this.stage.activeId.set(question.id);
    });
    interval(REFRESH_MS)
      .pipe(
        filter(() => document.visibilityState === 'visible' && this.answers.hasValue()),
        switchMap(() => this.newAnswers(this.id())),
        takeUntilDestroyed(),
      )
      .subscribe((answers) => this.receive(answers));
    inject(DestroyRef).onDestroy(() => {
      this.stage.activeId.set(null);
      this.stage.announcedId.set(null);
    });
  }

  /** What the app knows, at once. Then what the server says. */
  private openQuestion(id: string, position: GeoPoint | null): Observable<Question> {
    const known =
      this.nearby.find(id, this.auth.user()?.id ?? '', position) ?? this.conversations.question(id);
    const fresh = this.api.find(id, position).pipe(
      map((question) => {
        const shown = this.question.hasValue() ? this.question.value() : known;
        // They may have liked it in the meantime.
        return known && shown && shown.liked !== known.liked
          ? { ...question, liked: shown.liked, likesCount: shown.likesCount }
          : question;
      }),
      tap((question) => this.conversations.keep(question)),
    );
    if (!known) {
      return fresh;
    }
    this.conversations.keep(known);
    return concat(of(known), fresh.pipe(unlessUnreachable()));
  }

  private openAnswers(id: string): Observable<Answer[]> {
    const known = this.conversations.answers(id);
    const fresh = this.api.answers(id).pipe(
      map((answers) => {
        // They may have answered in the meantime.
        const shown = this.answers.hasValue() && this.id() === id ? this.answers.value() : [];
        const ids = new Set(answers.map((answer) => answer.id));
        return known ? [...answers, ...shown.filter((answer) => !ids.has(answer.id))] : answers;
      }),
      tap((answers) => this.conversations.keepAnswers(id, answers)),
    );
    return known ? concat(of(known), fresh.pipe(unlessUnreachable())) : fresh;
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

  private newAnswers(id: string): Observable<Answer[]> {
    return this.api.answers(id).pipe(
      // They may have gone to another question in the meantime.
      filter(() => id === this.id()),
      catchError(() => EMPTY),
    );
  }

  /** Shows the answers that others gave in the meantime, without moving what is being read. */
  private receive(answers: Answer[]): void {
    if (this.answers.hasValue() && answers.length > this.answers.value().length) {
      this.answers.set(answers);
      if (this.question.hasValue()) {
        this.count(this.question.value(), answers);
      }
    }
  }

  /** Keeps the question, here and in the list, in step with its answers. */
  private count(question: Question, answers: Answer[]): void {
    this.conversations.keepAnswers(question.id, answers);
    const changes = { answersCount: answers.length, latestAnswers: answers.slice(-3).reverse() };
    this.question.update((current) => current && { ...current, ...changes });
    this.nearby.feed.update(question.id, changes);
  }

  protected addAnswer(question: Question, answer: Answer): void {
    if (this.answers.hasValue()) {
      // It may have come in with the others already.
      const answers = [...this.answers.value().filter(({ id }) => id !== answer.id), answer];
      this.answers.set(answers);
      this.count(question, answers);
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

/** Without a connection, what is already on the screen is better than an error. */
function unlessUnreachable<T>() {
  return catchError<T, Observable<T>>((error: unknown) =>
    toApiError(error).code === 'unreachable' ? EMPTY : throwError(() => error),
  );
}
