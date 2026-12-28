import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { QuestionDraft } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { Auth } from '../../core/auth/auth';
import { DEFAULT_CITY } from '../../core/location/cities';
import { GeoPoint } from '../../core/location/geo-point';
import { ViewerLocation } from '../../core/location/viewer-location';
import { AppSettings } from '../../core/settings/app-settings';
import { Toaster } from '../../core/toast/toaster';
import { Field } from '../../shared/field/field';
import { FormError } from '../../shared/field/form-error';
import { submitWith } from '../../shared/field/form-submission';
import { Icon } from '../../shared/icon/icon';
import { MapStage } from '../../shared/map/map-stage';

/** Writes a question. It takes shape on the map, over the place it is about, while people type. */
@Component({
  selector: 'app-ask-page',
  imports: [Field, FormError, FormField, FormRoot, Icon, RouterLink],
  templateUrl: './ask-page.html',
  styleUrl: './ask-page.scss',
})
export class AskPage {
  private readonly api = inject(QuestionsApi);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly stage = inject(MapStage);
  private readonly toaster = inject(Toaster);

  private readonly start: GeoPoint = inject(ViewerLocation).point() ?? pointOf(DEFAULT_CITY);
  private readonly draft = signal<QuestionDraft>({
    title: '',
    content: '',
    placeName: '',
    location: this.start,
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

  constructor() {
    // Moves from before are not an answer to "Where is it?".
    this.stage.picked.set(null);

    effect(() => {
      const { title } = this.draft();
      this.stage.show({
        camera: { kind: 'place', center: this.start, zoom: 15.5 },
        picking: { name: this.auth.user()?.name ?? '', text: title || 'Here?', kind: 'question' },
      });
    });
    effect(() => {
      const location = this.stage.picked();
      if (location) {
        untracked(() => this.draft.update((draft) => ({ ...draft, location })));
      }
    });
  }

  private async post(): Promise<void> {
    const question = await firstValueFrom(this.api.create(this.draft()));
    this.toaster.show('Your question is on the map.');
    this.stage.announcedId.set(question.id);
    await this.router.navigate(['/questions', question.id]);
  }
}

function pointOf({ latitude, longitude }: GeoPoint): GeoPoint {
  return { latitude, longitude };
}
