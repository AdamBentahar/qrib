import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  Injector,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { debounceTime, filter, fromEvent, map, startWith } from 'rxjs';
import { Icon } from '../../shared/icon/icon';
import { Logo } from '../../shared/logo/logo';
import { MapStage } from '../../shared/map/map-stage';
import { AccountMenu } from './account-menu';

/** How a page wants to share the screen of a phone, in the data of its route. */
export interface SheetData {
  /** How much of the screen the map keeps, from 0 to 1. */
  mapShare: number;
  /** Whether the page needs the whole sheet, without the navigation. */
  isFocused?: boolean;
}

/** The pages that people come back to, and expect as they left them. */
const LISTS = ['/', '/favorites'];
/** What is left of the sheet when the map is open: 6.5rem, as in shell.scss. */
const PEEK_PX = 104;
const DEFAULTS: SheetData = { mapShare: 0.4 };
/** As in shell.scss. */
const WIDE_SCREEN = '(min-width: 768px), (orientation: landscape) and (max-height: 500px)';

/**
 * The frame around the pages of a user. On a computer they are in a panel next to the map. On a
 * phone they are an ordinary page that scrolls over it, and a tap on the map opens it whole.
 */
@Component({
  selector: 'app-shell',
  imports: [AccountMenu, Icon, Logo, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  host: {
    '[class.focused]': 'layout().isFocused',
    '[class.risen]': 'isRisen()',
    '[class.map-open]': 'isMapOpen()',
    '[class.dragged]': 'pull() !== null',
    '[style.--map-share]': 'layout().mapShare',
    '[style.--drag.px]': 'pull()',
  },
})
export class Shell {
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly stage = inject(MapStage);
  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');

  /** How far each page was scrolled, to find it like that again when going back. */
  private readonly positions = new Map<string, number>();
  private isGoingBack = false;
  /** Whether they press the tab of the page they are on, which means: back to the top. */
  private isStaying = false;
  private lastWidth = 0;

  protected readonly layout = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => ({ ...DEFAULTS, ...dataOf(this.router.routerState.snapshot.root) })),
    ),
    { requireSync: true },
  );
  /** On a phone, whether the map has the screen for itself. */
  protected readonly isMapOpen = signal(false);
  /** Whether the page of a phone has reached the top. */
  protected readonly isRisen = signal(false);
  /** How far a finger has pulled the sheet, in pixels. Null when nobody holds it. */
  protected readonly pull = signal<number | null>(null);
  private grabbedAt = 0;
  private wasDragged = false;

  private readonly size = toSignal(
    fromEvent(window, 'resize').pipe(
      debounceTime(120),
      // On a phone, only turning it counts. Its height changes all the time: the address bar
      // comes and goes, and the keyboard takes half of it. The map has nothing to do with that.
      filter(() => innerWidth !== this.lastWidth || matchMedia(WIDE_SCREEN).matches),
      startWith(null),
      map(() => ({ width: (this.lastWidth = innerWidth), height: innerHeight })),
    ),
    { requireSync: true },
  );
  private readonly isWide = computed(
    () => this.size().width > 0 && matchMedia(WIDE_SCREEN).matches,
  );

  constructor() {
    // The app says itself where a page starts.
    history.scrollRestoration = 'manual';

    effect(() => {
      const { height } = this.size();
      const { right } = this.surface().nativeElement.getBoundingClientRect();
      this.stage.insets.set(
        this.isWide()
          ? { top: 0, right: 0, bottom: 0, left: right }
          : {
              top: 64,
              right: 0,
              bottom: this.isMapOpen() ? PEEK_PX : height * (1 - this.layout().mapShare),
              left: 0,
            },
      );
    });
    effect(() =>
      this.stage.isTouchable.set(this.isWide() || this.isMapOpen() || this.stage.isPicking()),
    );
    inject(DestroyRef).onDestroy(() => this.stage.isTouchable.set(true));

    this.stage.tapped.pipe(takeUntilDestroyed()).subscribe(() => {
      if (!this.isWide() && !this.stage.isPicking() && !this.isMapOpen()) {
        this.toggleMap();
      }
    });
    fromEvent(window, 'scroll', { passive: true })
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        const { offsetTop } = this.surface().nativeElement;
        this.isRisen.set(!this.isWide() && scrollY > offsetTop - 64);
        // Scrolling is about the page: it comes back up.
        if (scrollY > 8) {
          this.isMapOpen.set(false);
        }
      });
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.positions.set(this.router.url, this.isWide() ? this.panel.scrollTop : scrollY);
        this.isGoingBack =
          event.navigationTrigger === 'popstate' ||
          // From a question to the list it came from, whatever the way.
          (this.router.url.startsWith('/questions/') && LISTS.includes(event.url));
        this.isStaying = event.url === this.router.url;
      } else if (event instanceof NavigationEnd) {
        this.isMapOpen.set(false);
        // Once the new page is there, and before it is painted.
        afterNextRender(() => this.settle(event.urlAfterRedirects), { injector: this.injector });
      }
    });
  }

  protected toggleMap(): void {
    if (this.wasDragged) {
      // The end of a pull, which has already been dealt with.
      this.wasDragged = false;
      return;
    }
    this.showMap(!this.isMapOpen());
  }

  protected grab(event: PointerEvent): void {
    this.wasDragged = false;
    if (scrollY === 0) {
      this.grabbedAt = event.clientY - (this.isMapOpen() ? this.openPull() : 0);
      this.pull.set(event.clientY - this.grabbedAt);
      (event.target as Element).setPointerCapture(event.pointerId);
    }
  }

  protected drag({ clientY }: PointerEvent): void {
    if (this.pull() !== null) {
      const start = this.isMapOpen() ? this.openPull() : 0;
      const pull = Math.min(Math.max(clientY - this.grabbedAt, 0), this.openPull());
      this.wasDragged ||= Math.abs(pull - start) > 6;
      this.pull.set(pull);
    }
  }

  /** Goes on to where the finger was heading. */
  protected release({ type }: PointerEvent): void {
    const pull = this.pull();
    this.pull.set(null);
    if (pull !== null && this.wasDragged && type === 'pointerup') {
      const share = pull / this.openPull();
      this.showMap(this.isMapOpen() ? share > 0.8 : share > 0.2);
    }
  }

  private showMap(isOpen: boolean): void {
    if (isOpen) {
      scrollTo({ top: 0, behavior: 'instant' });
    }
    this.isMapOpen.set(isOpen);
  }

  /** How far down the sheet is when the map is open, as in shell.scss. */
  private openPull(): number {
    return (1 - this.layout().mapShare) * this.size().height - PEEK_PX;
  }

  private get panel(): HTMLElement {
    return this.sheet().nativeElement;
  }

  private settle(url: string): void {
    const top = (this.isGoingBack && this.positions.get(url)) || 0;
    const scroller = this.isWide() ? this.panel : window;
    scroller.scrollTo({ top, behavior: this.isStaying ? 'smooth' : 'instant' });
  }
}

function dataOf(route: ActivatedRouteSnapshot): Partial<SheetData> {
  return route.firstChild ? dataOf(route.firstChild) : route.data;
}
