import { Component, computed, effect, inject, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Likes } from '../../core/api/likes';
import { Question } from '../../core/api/models';
import { Auth } from '../../core/auth/auth';
import { ViewerLocation } from '../../core/location/viewer-location';
import { AppSettings } from '../../core/settings/app-settings';
import { Icon } from '../../shared/icon/icon';
import { MapStage } from '../../shared/map/map-stage';
import { toBubble } from '../../shared/map/question-bubble';
import { QuestionList } from '../../shared/question-list/question-list';
import { NearbyQuestions, RADII } from './nearby-questions';

/** The questions around the user, closest first, in a list and on the map. */
@Component({
  selector: 'app-nearby-page',
  imports: [Icon, QuestionList, RouterLink],
  templateUrl: './nearby-page.html',
  styleUrl: './nearby-page.scss',
})
export class NearbyPage {
  private readonly auth = inject(Auth);
  private readonly likes = inject(Likes);
  private readonly nearby = inject(NearbyQuestions);
  private readonly viewer = inject(ViewerLocation);
  private readonly stage = inject(MapStage);

  protected readonly place = this.viewer.place;
  protected readonly radii = RADII;
  protected readonly radius = this.nearby.radius;
  protected readonly feed = this.nearby.feed;
  protected readonly reachKm = inject(AppSettings).value().answerRadiusKm;
  protected readonly activeId = this.stage.activeId;

  protected readonly summary = computed(() => {
    const { length } = this.feed.questions();
    if (this.feed.status() !== 'ready' || length === 0) {
      return '';
    }
    const count = length === 1 ? '1 question' : `${length} questions`;
    return this.feed.hasMore() ? `The closest ${count}` : count;
  });

  constructor() {
    const router = inject(Router);
    let isGoingBack = router.currentNavigation()?.trigger === 'popstate';

    effect(() => {
      const user = this.auth.user();
      const position = this.viewer.point();
      this.radius();
      if (user && position) {
        untracked(() => this.nearby.show(user.id, position, { keep: isGoingBack }));
        isGoingBack = false;
      } else if (user) {
        // Nothing can be sorted by distance before we know from where.
        void router.navigate(['/location'], { replaceUrl: true });
      }
    });
    effect(() => this.nearby.widenIfEmpty());
    effect(() => {
      const user = this.auth.user();
      const position = this.viewer.point();
      if (!user || !position) {
        return;
      }
      const bubbles = this.feed.questions().map(toBubble);
      this.stage.show({
        camera:
          bubbles.length > 0
            ? { kind: 'fit', points: [position, ...bubbles] }
            : { kind: 'place', center: position, zoom: 14 },
        bubbles: [
          { id: 'viewer', name: user.name, text: '', kind: 'viewer', ...position },
          ...bubbles,
        ],
        reach: { center: position, km: this.reachKm },
      });
    });
  }

  protected look({ target }: Event): void {
    const { selectedIndex } = target as HTMLSelectElement;
    this.nearby.lookWithin(RADII[selectedIndex]);
  }

  protected toggleLike(question: Question): void {
    this.likes.toggle(question).subscribe((state) => this.feed.update(question.id, state));
  }
}
