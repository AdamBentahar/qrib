import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Likes } from '../../core/api/likes';
import { Question } from '../../core/api/models';
import { QuestionFeed } from '../../core/api/question-feed';
import { QuestionsApi } from '../../core/api/questions-api';
import { ViewerLocation } from '../../core/location/viewer-location';
import { Icon } from '../../shared/icon/icon';
import { LocationDialog } from '../../shared/location/location-dialog';
import { MapComponent } from '../../shared/map/map';
import { MapMarker } from '../../shared/map/map-provider';
import { QuestionItem } from '../../shared/question-item/question-item';
import { QuestionList } from '../../shared/question-list/question-list';
import { LocationPrompt } from './location-prompt';

const RADII = [
  { label: '1 km', km: 1 },
  { label: '5 km', km: 5 },
  { label: '25 km', km: 25 },
  { label: 'Everywhere', km: null },
] as const;

type Radius = (typeof RADII)[number];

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
  private readonly api = inject(QuestionsApi);
  private readonly likes = inject(Likes);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewer = inject(ViewerLocation);

  protected readonly feed = new QuestionFeed();
  protected readonly place = this.viewer.place;

  protected readonly radii = RADII;
  protected readonly radius = signal<Radius>(RADII[2]);

  /** On a phone, the list and the map take turns. */
  protected readonly view = signal<'list' | 'map'>('list');
  protected readonly activeId = signal<string | null>(null);
  protected readonly activeQuestion = computed(() =>
    this.feed.questions().find(({ id }) => id === this.activeId()),
  );

  protected readonly markers = computed<MapMarker[]>(() => {
    const position = this.viewer.point();
    const questions = this.feed.questions().map(({ id, title, location }) => ({
      id,
      label: title,
      kind: 'question' as const,
      ...location,
    }));

    return position
      ? [...questions, { id: 'viewer', label: 'You', kind: 'viewer', ...position }]
      : questions;
  });

  constructor() {
    effect(() => {
      const position = this.viewer.point();
      const { km } = this.radius();
      if (position) {
        untracked(() => {
          this.activeId.set(null);
          this.feed.open((page) => this.api.nearby(position, km, page));
        });
      }
    });
    this.destroyRef.onDestroy(() => this.feed.close());
  }

  protected switchView(): void {
    this.activeId.set(null);
    this.view.update((view) => (view === 'list' ? 'map' : 'list'));
  }

  protected toggleLike(question: Question): void {
    this.likes
      .toggle(question)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => this.feed.update(question.id, state));
  }

  protected selectFromMap(id: string): void {
    this.activeId.set(id);
    this.host.nativeElement
      .querySelector(`[data-question="${CSS.escape(id)}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}
