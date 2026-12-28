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
import { DeviceDetail } from '../../core/device/detail';
import { BubbleLayer } from './bubble-layer';
import { MapBubble } from './map-bubble';
import { MapLoader } from './map-loader';
import { MapStage } from './map-stage';
import { MapView, Mood } from './map-view';
import { prefersDark } from './prefers-dark';

/** Draws what is on the stage, behind the pages. */
@Component({
  selector: 'app-map',
  imports: [MapBubble],
  template: `
    <div
      #canvas
      class="canvas"
      role="application"
      aria-label="Map"
      (mousedown)="keepFocus($event)"
    ></div>
    @if (scene().picking; as pick) {
      <div
        class="pick"
        [class.moving]="isMoving()"
        [style.left]="middle().x"
        [style.top]="middle().y"
      >
        <app-map-bubble
          [portrait]="pick.portrait"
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
})
export class MapComponent {
  private readonly loader = inject(MapLoader);
  private readonly stage = inject(MapStage);
  private readonly router = inject(Router);
  private readonly detail = inject(DeviceDetail);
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
  private readonly isDark = prefersDark();
  private readonly mood = computed<Mood>(() => {
    if (this.scene().isArrival) {
      return 'arrival';
    }
    return this.isDark() ? 'night' : 'day';
  });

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
    effect((onCleanup) => {
      const { camera, insets } = this.camera();
      const view = this.view();
      // The page that someone has asked for comes first. The map follows.
      onCleanup(afterPaint(() => view?.look(camera, insets)));
    });
    // The map reports back while it changes, which must not become a reason to change it again.
    effect(() => {
      const [view, detail] = [this.view(), this.detail.level()];
      untracked(() => view?.setDetail(detail));
    });
    effect(() => {
      const [view, isTouchable] = [this.view(), this.stage.isTouchable()];
      untracked(() => view?.setTouchable(isTouchable));
    });
    effect(() => {
      const [view, mood] = [this.view(), this.mood()];
      untracked(() => view?.setMood(mood));
    });
    effect(() => {
      const [view, reach] = [this.view(), this.reach()];
      untracked(() => view?.showReach(reach));
    });
    effect(() => {
      const view = this.view();
      if (view) {
        this.bubbles.show(view, this.scene().bubbles);
        this.bubbles.highlight(this.stage.activeId(), this.stage.announcedId());
        requestAnimationFrame(() => this.makeRoom());
      }
    });
    inject(DestroyRef).onDestroy(() => this.close());
  }

  /** Choosing a place is part of the form: it must not count as leaving the field before it. */
  protected keepFocus(event: MouseEvent): void {
    if (this.stage.isPicking()) {
      event.preventDefault();
    }
  }

  private async open(isCancelled: () => boolean): Promise<void> {
    try {
      const openMap = await this.loader.load();
      if (isCancelled()) {
        return;
      }
      const { camera } = this.scene();
      const view = await openMap({
        element: this.canvas().nativeElement,
        camera,
        insets: this.stage.insets(),
        mood: this.mood(),
        detail: this.detail.level(),
        onSlow: (to) => this.detail.lower(to),
        onMove: () => this.isMoving.set(true),
        onRest: () => {
          this.isMoving.set(false);
          this.makeRoom();
          this.nameThePick();
        },
        onTap: () => this.stage.tapped.next(),
        onPick: (center) => {
          this.stage.picked.set(center);
          this.nameThePick();
        },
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

  private makeRoom(): void {
    this.bubbles.makeRoom(this.stage.activeId(), this.stage.insets());
  }

  /** Saves people from typing the name of a place that the map can read out. */
  private nameThePick(): void {
    const { camera, picking } = this.scene();
    if (picking && camera.kind === 'place') {
      const place = this.stage.picked() ?? camera.center;
      this.stage.pickedName.set(this.view()?.nameOf(place) ?? null);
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

/** Runs once what has just changed is on the screen. Returns how to call it off. */
function afterPaint(run: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const frame = requestAnimationFrame(() => (timer = setTimeout(run)));
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}

function isSame(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
