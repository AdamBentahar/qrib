import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Question } from '../../core/api/models';
import { QuestionFeed } from '../../core/api/question-feed';
import { QuestionsApi } from '../../core/api/questions-api';
import { ViewerLocation } from '../../core/location/viewer-location';
import { Toaster } from '../../core/toast/toaster';
import { QuestionList } from '../../shared/question-list/question-list';

/** The questions the user liked, most recently liked first. */
@Component({
  selector: 'app-favorites-page',
  imports: [QuestionList, RouterLink],
  template: `
    <div class="container page">
      <h1 #heading class="mb-1" tabindex="-1">Favorites</h1>
      <p class="intro">The questions you liked, most recently liked first.</p>
      <app-question-list [feed]="feed" (likeToggled)="remove($event)">
        <h2>No favorites yet</h2>
        <p>Like a question to find it here again, for example to come back for its answers.</p>
        <a class="btn btn-primary" routerLink="/">See nearby questions</a>
      </app-question-list>
    </div>
  `,
  styles: `
    .page {
      max-width: calc(var(--qrib-reading-width) + 6rem);
      padding-block: 1.5rem 3rem;
    }

    // On a phone the rows reach the edges, as on the nearby page.
    app-question-list {
      display: block;
      margin-inline: -0.75rem;
    }

    .intro {
      margin-bottom: 1rem;
      color: var(--qrib-slate);
    }
  `,
})
export class FavoritesPage {
  private readonly api = inject(QuestionsApi);
  private readonly toaster = inject(Toaster);
  private readonly viewer = inject(ViewerLocation);

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly feed = new QuestionFeed();

  constructor() {
    effect(() => {
      const position = this.viewer.point();
      untracked(() => this.feed.open((page) => this.api.favorites(position, page)));
    });
    inject(DestroyRef).onDestroy(() => this.feed.close());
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
