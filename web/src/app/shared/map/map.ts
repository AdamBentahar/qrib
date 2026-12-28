import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { BubbleLayer } from './bubble-layer';
import { MapBubble } from './map-bubble';
import { MapLoader } from './map-loader';
import { MapStage } from './map-stage';
import { MapView } from './map-view';

/** Draws what is on the stage, behind the pages. */
@Component({
  selector: 'app-map',
  imports: [MapBubble],
  template: `
    <div #canvas class="canvas" role="application" aria-label="Map"></div>
    @if (scene().picking; as pick) {
      <div
        class="pick"
        [class.moving]="isMoving()"
        [style.left]="middle().x"
        [style.top]="middle().y"
      >
        <app-map-bubble
          [name]="pick.name"
          [text]="pick.text"
          [kind]="pick.kind"
          [class.folded]="!pick.text"
          [active]="true"
          inert
        />
        @if (pick.kind === 'question') {
          <span class="spot"></span>
        }
      </div>
    }
  `,
  styleUrl: './map.scss',
  host: { '[class.night]': "scene().mood === 'night'" },
})
export class MapComponent {
  private readonly loader = inject(MapLoader);
  private readonly stage = inject(MapStage);
  private readonly router = inject(Router);
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  private readonly view = signal<MapView | null>(null);
  private readonly bubbles = new BubbleLayer((id) => this.openQuestion(id));

  protected readonly scene = this.stage.scene;
  protected readonly isMoving = signal(false);
  /** The middle of what the interface leaves free. */
  protected readonly middle = computed(() => {
    const { top, right, bottom, left } = this.stage.insets();
    return {
      x: `calc(50% + ${(left - right) / 2}px)`,
      y: `calc(50% + ${(top - bottom) / 2}px)`,
    };
  });

  /** Compared by value: a new list of the same places must not move the map. */
  private readonly camera = computed(
    () => ({ camera: this.scene().camera, insets: this.stage.insets() }),
    { equal: isSame },
  );
  private readonly reach = computed(() => this.scene().reach, { equal: isSame });
  private readonly mood = computed(() => this.scene().mood);

  constructor() {
    const isRendered = signal(false);
    // After the page has painted: the map is heavy, and nobody has to wait for it.
    afterNextRender(() => setTimeout(() => isRendered.set(true)));

    effect((onCleanup) => {
      this.loader.provider();
      if (!isRendered()) {
        return;
      }
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
        this.close();
      });
      void untracked(() => this.open(() => cancelled));
    });
    effect(() => {
      const { camera, insets } = this.camera();
      this.view()?.look(camera, insets);
    });
    effect(() => this.view()?.setMood(this.mood()));
    effect(() => this.view()?.showReach(this.reach()));
    effect(() => {
      const view = this.view();
      if (view) {
        this.bubbles.show(view, this.scene().bubbles);
        this.bubbles.highlight(this.stage.activeId(), this.stage.announcedId());
        requestAnimationFrame(() => this.bubbles.makeRoom(this.stage.activeId()));
      }
    });
    inject(DestroyRef).onDestroy(() => this.close());
  }

  private async open(isCancelled: () => boolean): Promise<void> {
    try {
      const openMap = await this.loader.load();
      if (isCancelled()) {
        return;
      }
      const { camera, mood } = this.scene();
      const view = await openMap({
        element: this.canvas().nativeElement,
        camera,
        insets: this.stage.insets(),
        mood,
        onMove: () => this.isMoving.set(true),
        onRest: () => {
          this.isMoving.set(false);
          this.bubbles.makeRoom(this.stage.activeId());
        },
        onPick: (center) => this.stage.picked.set(center),
      });
      if (isCancelled()) {
        view.destroy();
      } else {
        this.view.set(view);
      }
    } catch (error) {
      // Everything but the map itself works without it, on a computer without WebGL for example.
      console.warn('The map could not be opened.', error);
      if (!isCancelled() && this.loader.provider() === 'google') {
        this.loader.fallBack();
      }
    }
  }

  private close(): void {
    this.bubbles.clear();
    this.view()?.destroy();
    this.view.set(null);
  }

  private openQuestion(id: string): void {
    void this.router.navigate(['/questions', id]);
  }
}

function isSame(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
