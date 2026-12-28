import {
  ApplicationRef,
  ComponentRef,
  EnvironmentInjector,
  createComponent,
  inject,
} from '@angular/core';
import { unfold } from './crowd';
import { MapBubble } from './map-bubble';
import { Bubble } from './map-stage';
import { Insets, MapView } from './map-view';

interface Pinned {
  bubble: Bubble;
  component: ComponentRef<MapBubble>;
  unpin: () => void;
}

/** Keeps the bubbles on the map in step with the data, touching only what changed. */
export class BubbleLayer {
  private readonly app = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly pinned = new Map<string, Pinned>();

  constructor(private readonly open: (id: string) => void) {}

  show(view: MapView, bubbles: readonly Bubble[]): void {
    const wanted = new Map(bubbles.map((bubble) => [bubble.id, bubble]));

    for (const [id, { bubble }] of this.pinned) {
      const next = wanted.get(id);
      if (next?.latitude !== bubble.latitude || next.longitude !== bubble.longitude) {
        this.remove(id);
      }
    }
    for (const bubble of bubbles) {
      const pinned = this.pinned.get(bubble.id) ?? this.add(view, bubble);
      pinned.bubble = bubble;
      pinned.component.setInput('portrait', bubble.portrait);
      pinned.component.setInput('text', bubble.text);
      pinned.component.setInput('waiting', bubble.isWaiting ?? false);
    }
  }

  highlight(activeId: string | null, announcedId: string | null): void {
    for (const [id, { component }] of this.pinned) {
      component.setInput('active', id === activeId);
      component.setInput('announced', id === announcedId);
    }
  }

  /**
   * Folds the bubbles that would cover others: the active one and the closest ones last, and never
   * for someone who has nothing to say.
   */
  makeRoom(activeId: string | null, covered: Insets): void {
    const rank = ({ bubble }: Pinned) => (bubble.id === activeId ? 0 : bubble.text ? 1 : 2);
    const order = [...this.pinned.values()].sort((a, b) => rank(a) - rank(b));
    const elements = order.map(({ component }) => component.location.nativeElement as HTMLElement);
    unfold(elements, {
      top: 0,
      left: covered.left,
      right: innerWidth - covered.right,
      bottom: innerHeight,
    });
    // The one that people point at always speaks.
    const active = this.pinned.get(activeId ?? '')?.component.location.nativeElement as
      HTMLElement | undefined;
    active?.classList.remove('folded');
    // What can be read goes in front.
    elements.forEach((element, index) => {
      const isFolded = element.classList.contains('folded');
      element.parentElement!.style.zIndex = String((isFolded ? 0 : 100) + elements.length - index);
    });
  }

  clear(): void {
    [...this.pinned.keys()].forEach((id) => this.remove(id));
  }

  private add(view: MapView, bubble: Bubble): Pinned {
    const component = createComponent(MapBubble, { environmentInjector: this.environmentInjector });
    component.setInput('portrait', bubble.portrait);
    component.setInput('kind', bubble.kind);
    component.instance.opened.subscribe(() => this.open(bubble.id));
    this.app.attachView(component.hostView);

    // The map moves the element it is given, which leaves the bubble free to move on its own.
    const anchor = document.createElement('div');
    anchor.append(component.location.nativeElement as HTMLElement);
    const pinned = { bubble, component, unpin: view.pin(anchor, bubble) };
    this.pinned.set(bubble.id, pinned);
    return pinned;
  }

  private remove(id: string): void {
    const pinned = this.pinned.get(id);
    pinned?.unpin();
    pinned?.component.destroy();
    this.pinned.delete(id);
  }
}
