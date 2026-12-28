import {
  Component,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormField, FormRoot, form, maxLength } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Conversations } from '../../core/api/conversations';
import { QuestionDraft } from '../../core/api/models';
import { QuestionsApi } from '../../core/api/questions-api';
import { Auth } from '../../core/auth/auth';
import { Drafts } from '../../core/drafts/drafts';
import { DEFAULT_CITY } from '../../core/location/cities';
import { GeoPoint } from '../../core/location/geo-point';
import { ViewerLocation } from '../../core/location/viewer-location';
import { AppSettings } from '../../core/settings/app-settings';
import { Toaster } from '../../core/toast/toaster';
import { Field } from '../../shared/field/field';
import { filledIn } from '../../shared/field/filled-in';
import { FormError } from '../../shared/field/form-error';
import { submitWith } from '../../shared/field/form-submission';
import { Icon } from '../../shared/icon/icon';
import { MapStage } from '../../shared/map/map-stage';

type Words = Pick<QuestionDraft, 'title' | 'content' | 'placeName'>;

const DRAFT = 'question';

/** Writes a question. It takes shape on the map, over the place it is about, while people type. */
@Component({
  selector: 'app-ask-page',
  imports: [Field, FormError, FormField, FormRoot, Icon, RouterLink],
  templateUrl: './ask-page.html',
  styleUrl: './ask-page.scss',
})
export class AskPage {
  private readonly api = inject(QuestionsApi);
  private readonly conversations = inject(Conversations);
  private readonly auth = inject(Auth);
  private readonly drafts = inject(Drafts);
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  private readonly router = inject(Router);
  private readonly stage = inject(MapStage);
  private readonly toaster = inject(Toaster);

  private readonly start: GeoPoint = inject(ViewerLocation).point() ?? pointOf(DEFAULT_CITY);
  private readonly draft = signal<QuestionDraft>({
    title: '',
    content: '',
    placeName: '',
    ...this.drafts.read<Words>(DRAFT),
    location: this.start,
  });

  protected readonly form = form(
    this.draft,
    (question) => {
      filledIn(question.title, 'Write your question in a few words.');
      maxLength(question.title, 120, { message: 'Keep it under 120 characters.' });
      filledIn(question.content, 'Add what people need to know to help you.');
      maxLength(question.content, 2_000, { message: 'Keep it under 2,000 characters.' });
      maxLength(question.placeName, 80, { message: 'Keep it under 80 characters.' });
    },
    { submission: submitWith(() => this.post()) },
  );

  protected readonly radiusKm = inject(AppSettings).value().answerRadiusKm;

  /** The last name that came from the map, and not from the user. */
  private suggestedName = '';

  constructor() {
    // Moves from before are not an answer to "Where is it?".
    this.stage.picked.set(null);
    this.stage.pickedName.set(null);

    effect(() => {
      const { title, content, placeName } = this.draft();
      this.drafts.keep(DRAFT, {
        title,
        content,
        placeName: this.isSuggested(placeName) ? '' : placeName,
      });
      this.stage.show({
        camera: { kind: 'place', center: this.start, zoom: 15.5 },
        picking: {
          portrait: this.auth.user()?.portrait ?? 0,
          text: title || 'Here?',
          kind: 'question',
        },
      });
    });
    effect(() => {
      const name = this.stage.pickedName();
      untracked(() => this.suggest(name ?? ''));
    });
    afterNextRender(() => {
      // On a phone, the keyboard would cover the map before anyone has seen it.
      if (matchMedia('(hover: hover)').matches) {
        this.title().nativeElement.focus({ preventScroll: true });
      }
    });
    effect(() => {
      const location = this.stage.picked();
      if (location) {
        untracked(() => this.draft.update((draft) => ({ ...draft, location })));
      }
    });
  }

  /** Fills in the name of the place, but never over what someone has typed. */
  private suggest(name: string): void {
    if (this.isSuggested(this.draft().placeName)) {
      this.suggestedName = name;
      this.draft.update((draft) => ({ ...draft, placeName: name.slice(0, 80) }));
    }
  }

  private isSuggested(name: string): boolean {
    return name === '' || name === this.suggestedName.slice(0, 80);
  }

  private async post(): Promise<void> {
    const question = await firstValueFrom(this.api.create(this.draft()));
    this.conversations.keep(question);
    this.drafts.forget(DRAFT);
    this.toaster.show('Your question is on the map.');
    this.stage.announcedId.set(question.id);
    await this.router.navigate(['/questions', question.id]);
  }
}

function pointOf({ latitude, longitude }: GeoPoint): GeoPoint {
  return { latitude, longitude };
}
