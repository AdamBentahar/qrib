import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormField, FormRoot, form, maxLength } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { Answer } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { Drafts } from '../../core/drafts/drafts';
import { ViewerLocation } from '../../core/location/viewer-location';
import { filledIn } from '../../shared/field/filled-in';
import { submitWith } from '../../shared/field/form-submission';
import { Icon } from '../../shared/icon/icon';

/** Where people write an answer. It grows with what they say. */
@Component({
  selector: 'app-answer-form',
  imports: [FormField, FormRoot, Icon],
  template: `
    <form #element [formRoot]="form">
      <label for="answer">
        <span class="visually-hidden">Your answer</span>
        You are close enough to answer
      </label>
      <div class="box" [class.is-invalid]="problem()">
        <textarea
          id="answer"
          dir="auto"
          rows="1"
          placeholder="What do you know?"
          aria-describedby="answer-problem"
          [formField]="form.content"
          (keydown.control.enter)="element.requestSubmit()"
          (keydown.meta.enter)="element.requestSubmit()"
        ></textarea>
        <button
          type="submit"
          aria-label="Post answer"
          [class.ready]="form.content().value().trim()"
          [disabled]="form().submitting()"
        >
          <app-icon name="send" />
        </button>
      </div>
      <p id="answer-problem" class="problem" role="alert">{{ problem() }}</p>
    </form>
  `,
  styleUrl: './answer-form.scss',
})
export class AnswerForm {
  private readonly api = inject(QuestionsApi);
  private readonly drafts = inject(Drafts);
  private readonly viewer = inject(ViewerLocation);

  readonly questionId = input.required<string>();

  readonly answered = output<Answer>();

  private readonly draft = signal({ content: '' });
  private readonly draftKey = computed(() => `answer.${this.questionId()}`);

  protected readonly form = form(
    this.draft,
    ({ content }) => {
      filledIn(content, 'Write your answer first.');
      maxLength(content, 2_000, { message: 'Keep it under 2,000 characters.' });
    },
    { submission: submitWith(() => this.post()) },
  );

  protected readonly problem = computed(() => {
    const content = this.form.content();
    const errors = content.touched() ? content.errors() : [];
    return [...errors, ...this.form().errors()][0]?.message ?? '';
  });

  constructor() {
    effect(() => {
      const { content = '' } = this.drafts.read<{ content: string }>(this.draftKey());
      untracked(() => this.draft.set({ content }));
    });
    effect(() => {
      const draft = this.draft();
      untracked(() => this.drafts.keep(this.draftKey(), draft));
    });
  }

  private async post(): Promise<void> {
    const { content } = this.draft();
    const answer = await firstValueFrom(
      this.api.answer(this.questionId(), content, this.viewer.point()),
    );
    this.form().reset({ content: '' });
    this.answered.emit(answer);
  }
}
