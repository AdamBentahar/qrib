import { Component, input, model, output } from '@angular/core';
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

  readonly likeToggled = output<Question>();

  protected readonly placeholders = [1, 2, 3, 4];
}
