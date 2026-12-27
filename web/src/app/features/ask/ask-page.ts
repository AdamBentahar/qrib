import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { QuestionDraft } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { DEFAULT_CITY } from '../../core/location/cities';
import { ViewerLocation } from '../../core/location/viewer-location';
import { AppSettings } from '../../core/settings/app-settings';
import { Toaster } from '../../core/toast/toaster';
import { Field } from '../../shared/field/field';
import { FormError } from '../../shared/field/form-error';
import { submitWith } from '../../shared/field/form-submission';
import { LocationPicker } from '../../shared/location/location-picker';

@Component({
  selector: 'app-ask-page',
  imports: [Field, FormError, FormField, FormRoot, LocationPicker],
  templateUrl: './ask-page.html',
  styleUrl: './ask-page.scss',
})
export class AskPage {
  private readonly api = inject(QuestionsApi);
  private readonly router = inject(Router);
  private readonly toaster = inject(Toaster);

  private readonly draft = signal<QuestionDraft>({
    title: '',
    content: '',
    placeName: '',
    location: inject(ViewerLocation).point() ?? toPoint(DEFAULT_CITY),
  });

  protected readonly form = form(
    this.draft,
    (question) => {
      required(question.title, { message: 'Write your question in a few words.' });
      maxLength(question.title, 120, { message: 'Keep it under 120 characters.' });
      required(question.content, { message: 'Add what people need to know to help you.' });
      maxLength(question.content, 2_000, { message: 'Keep it under 2,000 characters.' });
      maxLength(question.placeName, 80, { message: 'Keep it under 80 characters.' });
    },
    { submission: submitWith(() => this.post()) },
  );

  protected readonly radiusKm = inject(AppSettings).value().answerRadiusKm;
  protected readonly locationHint =
    'Move the map to put the pin on the place you are asking about. Everyone can see it.';

  private async post(): Promise<void> {
    const question = await firstValueFrom(this.api.create(this.draft()));
    this.toaster.show('Question posted.');
    await this.router.navigate(['/questions', question.id]);
  }
}

function toPoint({ latitude, longitude }: typeof DEFAULT_CITY) {
  return { latitude, longitude };
}
