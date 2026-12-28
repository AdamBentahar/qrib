import { Injector, afterNextRender, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

/** The pages that people come back to, and expect as they left them. */
const LISTS = ['/', '/favorites'];

interface PageFrame {
  /** What scrolls: a panel, or the window. */
  scroller: () => HTMLElement | Window;
  /** Where the pages are shown. */
  page: () => HTMLElement;
  onArrival: () => void;
}

/**
 * Does what a browser does when it opens a page, which an app on one page has to do itself: starts
 * at the top, goes back to where people were, and moves the focus along for keyboards and screen
 * readers. Call it in a constructor.
 */
export function welcomePages({ scroller, page, onArrival }: PageFrame): void {
  const injector = inject(Injector);
  const router = inject(Router);
  const positions = new Map<string, number>();
  let isGoingBack = false;
  let isStaying = false;

  history.scrollRestoration = 'manual';

  const arrive = (url: string) => {
    const top = (isGoingBack && positions.get(url)) || 0;
    // Pressing the tab of the page they are on means: back to the top.
    scroller().scrollTo({ top, behavior: isStaying ? 'smooth' : 'instant' });
    // The link they pressed is gone with its page. Some pages choose what to focus themselves.
    if (document.activeElement === document.body) {
      page().focus({ preventScroll: true });
    }
  };

  router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
    if (event instanceof NavigationStart) {
      const from = scroller();
      positions.set(router.url, from instanceof Window ? from.scrollY : from.scrollTop);
      isGoingBack =
        event.navigationTrigger === 'popstate' ||
        // From a question to the list it came from, whatever the way.
        (router.url.startsWith('/questions/') && LISTS.includes(event.url));
      isStaying = event.url === router.url;
    } else if (event instanceof NavigationEnd) {
      onArrival();
      // Once the new page is there, and before it is painted.
      afterNextRender(() => arrive(event.urlAfterRedirects), { injector });
    }
  });
}
