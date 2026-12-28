import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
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
import { welcomePages } from './page-arrival';
import { SheetGrip } from './sheet-grip';

/** How a page wants to share the screen of a phone, in the data of its route. */
export interface SheetData {
  /** How much of the screen the map keeps, from 0 to 1. */
  mapShare: number;
  /** Whether the page needs the whole sheet, without the navigation. */
  isFocused?: boolean;
}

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
  imports: [AccountMenu, Icon, Logo, RouterLink, RouterLinkActive, RouterOutlet, SheetGrip],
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
  private readonly router = inject(Router);
  private readonly stage = inject(MapStage);
  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');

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
  /** How far down the sheet is when the map is open, as in shell.scss. */
  protected readonly travel = computed(
    () => (1 - this.layout().mapShare) * this.size().height - PEEK_PX,
  );

  constructor() {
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
        this.showMap(true);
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
    welcomePages({
      scroller: () => (this.isWide() ? this.sheet().nativeElement : window),
      page: () => this.page().nativeElement,
      onArrival: () => this.isMapOpen.set(false),
    });
  }

  protected showMap(isOpen: boolean): void {
    if (isOpen) {
      scrollTo({ top: 0, behavior: 'instant' });
    }
    this.isMapOpen.set(isOpen);
  }
}

function dataOf(route: ActivatedRouteSnapshot): Partial<SheetData> {
  return route.firstChild ? dataOf(route.firstChild) : route.data;
}
