import { Component, inject, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { Answer } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { ViewerLocation } from '../../core/location/viewer-location';
import { Field } from '../../shared/field/field';
import { FormError } from '../../shared/field/form-error';
import { submitWith } from '../../shared/field/form-submission';

@Component({
  selector: 'app-answer-form',
  imports: [Field, FormError, FormField, FormRoot],
  template: `
    <form [formRoot]="form">
      <app-field
        label="Your answer"
        controlId="answer"
        hint="People will see roughly how far you are from this place, not where you are."
        [field]="form.content"
      >
        <textarea
          id="answer"
          class="form-control"
          dir="auto"
          rows="4"
          [formField]="form.content"
        ></textarea>
      </app-field>
      <app-form-error [form]="form" />
      <button type="submit" class="btn btn-primary" [disabled]="form().submitting()">
        {{ form().submitting() ? 'Posting…' : 'Post answer' }}
      </button>
    </form>
  `,
})
export class AnswerForm {
  private readonly api = inject(QuestionsApi);
  private readonly viewer = inject(ViewerLocation);

  readonly questionId = input.required<string>();

  readonly answered = output<Answer>();

  private readonly draft = signal({ content: '' });

  protected readonly form = form(
    this.draft,
    ({ content }) => {
      required(content, { message: 'Write your answer first.' });
      maxLength(content, 2_000, { message: 'Keep it under 2,000 characters.' });
    },
    { submission: submitWith(() => this.post()) },
  );

  focus(): void {
    this.form.content().focusBoundControl();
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
