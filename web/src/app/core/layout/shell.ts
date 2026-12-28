import {
  Component,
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
const DEFAULTS: SheetData = { mapShare: 0.4 };
/** As in shell.scss. */
const WIDE_SCREEN = '(min-width: 768px), (orientation: landscape) and (max-height: 500px)';

/**
 * The frame around the pages of a user. On a computer they are in a panel next to the map. On a
 * phone they are on a sheet that slides over it: the sheet is a page that scrolls, with a gap at
 * the top through which the map can be seen and touched.
 */
@Component({
  selector: 'app-shell',
  imports: [AccountMenu, Icon, Logo, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  host: { '[class.focused]': 'layout().isFocused', '[class.risen]': 'isRisen()' },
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
  protected readonly isMapOpen = signal(false);
  /** Whether the sheet of a phone has reached the top. */
  protected readonly isRisen = signal(false);
  private readonly size = toSignal(
    fromEvent(window, 'resize').pipe(
      debounceTime(120),
      // The keyboard of a phone takes half of the screen. The map has nothing to do with it.
      filter(() => innerWidth !== this.lastWidth || !isTyping()),
      startWith(null),
      map(() => ({ width: (this.lastWidth = innerWidth), height: innerHeight })),
    ),
    { requireSync: true },
  );
  private readonly isWide = computed(
    () => this.size().width > 0 && matchMedia(WIDE_SCREEN).matches,
  );

  constructor() {
    effect(() => {
      const { height } = this.size();
      const { right } = this.surface().nativeElement.getBoundingClientRect();
      this.stage.insets.set(
        this.isWide()
          ? { top: 0, right: 0, bottom: 0, left: right }
          : { top: 64, right: 0, bottom: height * (1 - this.layout().mapShare), left: 0 },
      );
    });

    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.positions.set(this.router.url, this.sheet().nativeElement.scrollTop);
        this.isGoingBack =
          event.navigationTrigger === 'popstate' ||
          // From a question to the list it came from, whatever the way.
          (this.router.url.startsWith('/questions/') && LISTS.includes(event.url));
        this.isStaying = event.url === this.router.url;
      } else if (event instanceof NavigationEnd) {
        // Once the new page is there, and before it is painted.
        afterNextRender(() => this.settle(event.urlAfterRedirects), { injector: this.injector });
      }
    });
    afterNextRender(() => this.settle(this.router.url));
  }

  protected toggleMap(): void {
    this.scrollTo(this.isMapOpen() ? this.restingPosition() : 0, 'smooth');
  }

  protected onScroll(): void {
    const { offsetTop } = this.surface().nativeElement;
    this.isRisen.set(!this.isWide() && this.scrollTop > offsetTop - 64);
    this.isMapOpen.set(!this.isWide() && this.scrollTop < this.restingPosition() / 2);
  }

  private get scrollTop(): number {
    return this.sheet().nativeElement.scrollTop;
  }

  private settle(url: string): void {
    const position = this.isGoingBack ? this.positions.get(url) : undefined;
    this.scrollTo(position ?? this.restingPosition(), this.isStaying ? 'smooth' : 'instant');
  }

  private scrollTo(top: number, behavior: ScrollBehavior): void {
    this.sheet().nativeElement.scrollTo({ top, behavior });
  }

  /** Where the sheet leaves the map the share of the screen that the page wants. */
  private restingPosition(): number {
    return this.isWide()
      ? 0
      : this.surface().nativeElement.offsetTop - this.size().height * this.layout().mapShare;
  }
}

function isTyping(): boolean {
  return document.activeElement?.matches('input, textarea') ?? false;
}

function dataOf(route: ActivatedRouteSnapshot): Partial<SheetData> {
  return route.firstChild ? dataOf(route.firstChild) : route.data;
}
