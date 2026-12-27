import { Component, computed, input, model, output } from '@angular/core';
import { Question } from '../../core/api/models';
import { QuestionFeed } from '../../core/api/question-feed';
import { QuestionItem } from '../question-item/question-item';

/** Shows a feed in all of its states. The projected content is what to say when it is empty. */
@Component({
  selector: 'app-question-list',
  imports: [QuestionItem],
  templateUrl: './question-list.html',
  styleUrl: './question-list.scss',
})
export class QuestionList {
  readonly feed = input.required<QuestionFeed>();
  /** The question under the pointer or the focus, to highlight it elsewhere. */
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

  protected readonly placeholders = [1, 2, 3, 4];
}
