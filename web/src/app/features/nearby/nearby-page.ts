import { Component, ElementRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Likes } from '../../core/api/likes';
import { Question } from '../../core/api/models';
import { Auth } from '../../core/auth/auth';
import { ViewerLocation } from '../../core/location/viewer-location';
import { AppSettings } from '../../core/settings/app-settings';
import { Icon } from '../../shared/icon/icon';
import { LocationDialog } from '../../shared/location/location-dialog';
import { MapComponent } from '../../shared/map/map';
import { MapMarker, Reach } from '../../shared/map/map-provider';
import { DistancePipe } from '../../shared/pipes/distance-pipe';
import { QuestionItem } from '../../shared/question-item/question-item';
import { QuestionList } from '../../shared/question-list/question-list';
import { LocationPrompt } from './location-prompt';
import { NearbyQuestions, RADII } from './nearby-questions';

/** The questions around the user, closest first, as a list and on a map. */
@Component({
  selector: 'app-nearby-page',
  imports: [
    Icon,
    LocationDialog,
    LocationPrompt,
    MapComponent,
    QuestionItem,
    QuestionList,
    RouterLink,
  ],
  templateUrl: './nearby-page.html',
  styleUrl: './nearby-page.scss',
})
export class NearbyPage {
  private readonly auth = inject(Auth);
  private readonly likes = inject(Likes);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly nearby = inject(NearbyQuestions);
  private readonly distance = new DistancePipe();
  private readonly viewer = inject(ViewerLocation);

  protected readonly place = this.viewer.place;
  protected readonly radii = RADII;
  protected readonly radius = this.nearby.radius;
  protected readonly view = this.nearby.view;
  protected readonly feed = this.nearby.feed;
  protected readonly reachKm = inject(AppSettings).value().answerRadiusKm;
  protected readonly reach = computed<Reach | null>(() => {
    const center = this.viewer.point();
    return center && { center, km: this.reachKm };
  });
  protected readonly summary = computed(() => {
    const { km } = this.radius();
    const area = km === null ? 'in all' : `within ${km} km`;
    const questions = this.feed.questions();
    if (this.feed.status() !== 'ready' || questions.length === 0) {
      return km === null ? 'All questions, closest first.' : `Questions ${area}, closest first.`;
    }
    const count = questions.length === 1 ? '1 question' : `${questions.length} questions`;
    const found = this.feed.hasMore() ? `The closest ${count}` : count;

    return `${found} ${area}. You can answer within ${this.reachKm} km.`;
  });
  protected readonly activeId = signal<string | null>(null);
  protected readonly activeQuestion = computed(() =>
    this.feed.questions().find(({ id }) => id === this.activeId()),
  );

  /** Whether the map needs to explain what yellow means. */
  protected readonly hasWaiting = computed(() =>
    this.feed.questions().some(({ answersCount }) => answersCount === 0),
  );

  protected readonly markers = computed<MapMarker[]>(() => {
    const position = this.viewer.point();
    const questions = this.feed
      .questions()
      .map(({ id, title, location, distanceM, answersCount }) => ({
        id,
        label: title,
        tag: this.distance.transform(distanceM ?? 0),
        kind: 'question' as const,
        isWaiting: answersCount === 0,
        ...location,
      }));

    return position
      ? [...questions, { id: 'viewer', label: '', tag: 'You', kind: 'viewer', ...position }]
      : questions;
  });

  constructor() {
    let isGoingBack = inject(Router).currentNavigation()?.trigger === 'popstate';

    effect(() => {
      const user = this.auth.user();
      const position = this.viewer.point();
      this.radius();
      if (user && position) {
        untracked(() => {
          this.activeId.set(null);
          this.nearby.show(user.id, position, { keep: isGoingBack });
        });
        isGoingBack = false;
      }
    });
  }

  protected switchView(): void {
    this.activeId.set(null);
    this.view.update((view) => (view === 'list' ? 'map' : 'list'));
  }

  protected toggleLike(question: Question): void {
    this.likes.toggle(question).subscribe((state) => this.feed.update(question.id, state));
  }

  protected selectFromMap(id: string): void {
    this.activeId.set(id);
    this.host.nativeElement
      .querySelector(`[data-question="${CSS.escape(id)}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}
