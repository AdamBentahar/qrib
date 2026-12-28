import { Component, computed, input } from '@angular/core';

/** How many drawings there are in public/portraits. The API counts on the same number. */
export const PORTRAITS = 48;

const BACKDROPS = [
  ['#ffd9b8', '#ffb88a'],
  ['#c9daff', '#93b4ff'],
  ['#cdeed9', '#8fd6ae'],
  ['#e6d8ff', '#bf9fff'],
  ['#ffd6de', '#ff9fb4'],
  ['#ffe9ac', '#ffcf5c'],
  ['#c8ebf5', '#83cde6'],
] as const;

/** The portrait of someone. Decorative: their name is written next to it. */
@Component({
  selector: 'app-avatar',
  template: '',
  styles: `
    :host {
      display: inline-block;
      flex: none;
      width: 2.5rem;
      height: 2.5rem;
      border-radius: 50%;
      background-position: 50% 100%;
      background-size: cover;
    }
  `,
  host: { '[style.background-image]': 'picture()' },
})
export class Avatar {
  readonly portrait = input.required<number>();

  protected readonly picture = computed(() => {
    const [top, bottom] = BACKDROPS[this.portrait() % BACKDROPS.length];
    return `url(portraits/${this.portrait()}.webp), linear-gradient(${top}, ${bottom})`;
  });
}
