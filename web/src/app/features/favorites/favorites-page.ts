import { Component, ElementRef, effect, inject, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Question } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { ViewerLocation } from '../../core/location/viewer-location';
import { Auth } from '../../core/auth/auth';
import { DEFAULT_CITY } from '../../core/location/cities';
import { Toaster } from '../../core/toast/toaster';
import { MapStage } from '../../shared/map/map-stage';
import { toBubble } from '../../shared/map/question-bubble';
import { QuestionList } from '../../shared/question-list/question-list';
import { FavoriteQuestions } from './favorite-questions';

/** The questions the user liked, most recently liked first. */
@Component({
  selector: 'app-favorites-page',
  imports: [QuestionList, RouterLink],
  templateUrl: './favorites-page.html',
  styles: `
    h1 {
      outline: none;
    }

    .intro {
      margin-bottom: 1rem;
      color: var(--qrib-secondary);
    }
  `,
})
export class FavoritesPage {
  private readonly api = inject(QuestionsApi);
  private readonly toaster = inject(Toaster);
  private readonly viewer = inject(ViewerLocation);

  private readonly stage = inject(MapStage);
  private readonly auth = inject(Auth);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  private readonly favorites = inject(FavoriteQuestions);
  protected readonly feed = this.favorites.feed;
  protected readonly activeId = this.stage.activeId;

  constructor() {
    effect(() => {
      const user = this.auth.user();
      const position = this.viewer.point();
      if (user) {
        untracked(() => this.favorites.show(user.id, position));
      }
    });
    effect(() => {
      const user = this.auth.user();
      const position = this.viewer.point();
      const bubbles = this.feed.questions().map(toBubble);
      this.stage.show({
        camera:
          bubbles.length > 0
            ? { kind: 'fit', points: bubbles }
            : { kind: 'place', center: position ?? DEFAULT_CITY, zoom: 13 },
        bubbles:
          user && position
            ? [
                { id: 'viewer', portrait: user.portrait, text: '', kind: 'viewer', ...position },
                ...bubbles,
              ]
            : bubbles,
      });
    });
  }

  protected remove(question: Question): void {
    const putBack = this.feed.remove(question.id);
    // The button that had the focus is gone. Without this, keyboard users would start over.
    this.heading().nativeElement.focus({ preventScroll: true });

    this.api.unlike(question.id).subscribe({
      next: () =>
        this.toaster.show('Removed from favorites.', {
          label: 'Undo',
          run: () => this.undo(question, putBack),
        }),
      error: () => {
        putBack();
        this.toaster.show('This question was not removed. Try again.');
      },
    });
  }

  private undo(question: Question, putBack: () => void): void {
    this.api.like(question.id).subscribe({
      next: putBack,
      error: () => this.toaster.show('This question was not put back. Like it again to keep it.'),
    });
  }
}
