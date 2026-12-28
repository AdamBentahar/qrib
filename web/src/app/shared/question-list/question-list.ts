import { Component, computed, input, model, output } from '@angular/core';
import { Question } from '../../core/api/models';
import { QuestionFeed } from '../../core/api/question-feed';
import { QuestionCard } from '../question-card/question-card';

/** Shows a feed in all of its states. The projected content is what to say when it is empty. */
@Component({
  selector: 'app-question-list',
  imports: [QuestionCard],
  template: `
    @let source = feed();
    <div class="questions" [attr.aria-busy]="source.status() === 'loading'">
      @for (question of source.questions(); track question.id; let index = $index) {
        @if (question.id === firstOutOfReach()) {
          <p class="limit">Further than {{ reachKm() }} km: you can read, but not answer</p>
        }
        <app-question-card
          class="rise"
          [style.--index]="index"
          [question]="question"
          [active]="question.id === activeId()"
          (pointerenter)="point($event, question.id)"
          (pointerleave)="activeId.set(null)"
          (focusin)="activeId.set(question.id)"
          (focusout)="activeId.set(null)"
          (likeToggled)="likeToggled.emit(question)"
        />
      }
      @if (source.isEmpty()) {
        <div class="empty rise"><ng-content /></div>
      }

      @if (source.status() === 'loading') {
        <p class="visually-hidden" role="status">Loading questions</p>
        @for (placeholder of placeholders; track placeholder) {
          <div class="ghost" aria-hidden="true"></div>
        }
      }
    </div>

    @if (source.error(); as error) {
      <div class="alert alert-danger mt-3" role="alert">
        <p>{{ error.message }}</p>
        <button type="button" class="btn btn-danger" (click)="source.retry()">Try again</button>
      </div>
    }

    @if (source.hasMore() && source.status() === 'ready') {
      <div class="d-grid mt-3">
        <button type="button" class="btn btn-soft" (click)="source.loadMore()">
          Show more questions
        </button>
      </div>
    }
  `,
  styleUrl: './question-list.scss',
})
export class QuestionList {
  readonly feed = input.required<QuestionFeed>();
  /** The question under the pointer or the focus, to highlight it on the map. */
  readonly activeId = model<string | null>(null);
  /** How close people have to be to answer, for a list that is sorted by distance. */
  readonly reachKm = input<number | null>(null);

  readonly likeToggled = output<Question>();

  /** The first question that is too far to answer. A line is drawn above it. */
  protected readonly firstOutOfReach = computed(() => {
    const reachKm = this.reachKm();
    return reachKm === null
      ? undefined
      : this.feed()
          .questions()
          .find(({ distanceM }) => distanceM !== null && distanceM > reachKm * 1_000)?.id;
  });

  protected readonly placeholders = [1, 2, 3];

  /** A finger does not hover: the highlight would stay after it is gone. */
  protected point({ pointerType }: PointerEvent, id: string): void {
    if (pointerType === 'mouse') {
      this.activeId.set(id);
    }
  }
}
