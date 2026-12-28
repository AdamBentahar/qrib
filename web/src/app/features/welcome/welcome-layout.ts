import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, interval } from 'rxjs';
import { DEFAULT_CITY } from '../../core/location/cities';
import { GeoPoint } from '../../core/location/geo-point';
import { AppSettings } from '../../core/settings/app-settings';
import { Logo } from '../../shared/logo/logo';
import { Bubble, MapStage } from '../../shared/map/map-stage';
import { SCENES, Scene } from './scenes';

/** Long enough to read the question, then the answer. */
const STEP_MS = 2_600;
const STEPS = ['question', 'answer', 'pause'] as const;
/** As in welcome-layout.scss. */
const WIDE_SCREEN = '(min-width: 992px), (orientation: landscape) and (max-height: 500px)';

/** What a visitor sees first: a city at night whose people help each other, and the way in. */
@Component({
  selector: 'app-welcome-layout',
  imports: [Logo],
  template: `
    <app-logo />
    <header #words>
      <h1>Someone nearby knows.</h1>
      <p>Ask about any place. People within {{ radiusKm }}&nbsp;km answer.</p>
    </header>
    <main #form class="glass" (focusin)="isBusy.set(true)" (focusout)="isBusy.set(false)">
      <ng-content />
    </main>
  `,
  styleUrl: './welcome-layout.scss',
})
export class WelcomeLayout {
  private readonly stage = inject(MapStage);
  protected readonly radiusKm = inject(AppSettings).value().answerRadiusKm;

  /** Whether they are filling in the form. Nothing should move next to someone who types. */
  protected readonly isBusy = signal(false);
  private readonly step = signal(0);
  private readonly words = viewChild.required<ElementRef<HTMLElement>>('words');
  private readonly form = viewChild.required<ElementRef<HTMLElement>>('form');
  private readonly isWide = signal(true);
  /** Whether enough of the city can be seen to put people in it. */
  private readonly hasRoom = signal(true);

  private readonly people = computed(() => {
    if (!this.hasRoom()) {
      return [];
    }
    const current = Math.floor(this.step() / STEPS.length) % SCENES.length;
    const isAnswered = STEPS[this.step() % STEPS.length] !== 'question';

    // A phone only has room for the two who are talking.
    const scenes = this.isWide() ? SCENES : SCENES.map(closer);
    return scenes.flatMap(({ question, answer }, index): Bubble[] => {
      const isOn = index === current;
      if (!isOn && !this.isWide()) {
        return [];
      }
      const { says: asked, ...asker } = question;
      const { says: answered, ...helper } = answer;
      return [
        { ...asker, id: `asker-${index}`, kind: 'scene', text: isOn ? asked : '' },
        {
          ...helper,
          id: `helper-${index}`,
          kind: 'scene',
          text: isOn && isAnswered ? answered : '',
        },
      ];
    });
  });

  constructor() {
    // The page before this one may have been scrolled.
    scrollTo(0, 0);
    afterNextRender(() => this.measure());
    fromEvent(window, 'resize')
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.measure());

    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      interval(STEP_MS)
        .pipe(
          filter(() => !this.isBusy() && document.visibilityState === 'visible'),
          takeUntilDestroyed(),
        )
        .subscribe(() => this.step.update((step) => step + 1));
    } else {
      this.step.set(STEPS.indexOf('answer'));
    }

    effect(() => {
      const bubbles = this.people();
      const speaking = bubbles.filter(({ text }) => text);
      this.stage.show({
        camera: { kind: 'orbit', center: DEFAULT_CITY, isPaused: this.isBusy() },
        // Whoever speaks comes first, and gets the room.
        bubbles: [...speaking, ...bubbles.filter(({ text }) => !text)],
        isArrival: true,
      });
      // The question spreads over the city, and the answer lights up.
      this.stage.announcedId.set(speaking.length === 1 ? speaking[0].id : null);
      this.stage.activeId.set(speaking.length === 2 ? speaking[1].id : null);
    });
    inject(DestroyRef).onDestroy(() => {
      this.stage.announcedId.set(null);
      this.stage.activeId.set(null);
    });
  }

  /** The city turns in what the words and the form leave of the screen. */
  private measure(): void {
    const { offsetTop } = this.words().nativeElement;
    const { clientWidth } = this.form().nativeElement;
    this.isWide.set(matchMedia(WIDE_SCREEN).matches);
    this.hasRoom.set(offsetTop > 260 || (this.isWide() && innerHeight > 500));
    this.stage.insets.set(
      this.isWide()
        ? { top: 40, right: clientWidth + 56, bottom: innerHeight - offsetTop, left: 0 }
        : { top: 64, right: 0, bottom: innerHeight - offsetTop, left: 0 },
    );
  }
}

/** Brings two people close enough for a narrow screen. */
function closer({ question, answer }: Scene): Scene {
  const bring = <T extends GeoPoint>(role: T): T => ({
    ...role,
    latitude: DEFAULT_CITY.latitude + (role.latitude - DEFAULT_CITY.latitude) * 0.75,
    longitude: DEFAULT_CITY.longitude + (role.longitude - DEFAULT_CITY.longitude) * 0.1,
  });
  return { question: bring(question), answer: bring(answer) };
}
