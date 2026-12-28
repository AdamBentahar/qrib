import { Component, computed, input } from '@angular/core';

/** From the hour before sunrise to the hour after sunset. Dark enough for white letters. */
const SKIES = [
  ['#5b7cfa', '#3a4fc4'],
  ['#4a9d8f', '#2b6f73'],
  ['#c26a4a', '#93434a'],
  ['#8b6fd0', '#5e479f'],
  ['#4d87b8', '#2f5c8c'],
  ['#b0587f', '#7d3a68'],
] as const;

/** The initial of someone, always in the same colours. Decorative: their name is written next to it. */
@Component({
  selector: 'app-avatar',
  template: '',
  styles: `
    :host {
      display: inline-grid;
      flex: none;
      width: 2.5rem;
      height: 2.5rem;
      border-radius: 50%;
      color: #fff;
      container-type: size;
      font-weight: 600;
      letter-spacing: 0;
      line-height: 1;
      place-items: center;
      user-select: none;
    }

    // Drawn, not written: it must not be read out next to the name it stands for.
    :host::before {
      content: attr(data-initial) / '';
      font-size: 44cqh;
    }
  `,
  host: { '[style.background]': 'sky()', '[attr.data-initial]': 'initial()' },
})
export class Avatar {
  readonly name = input.required<string>();

  protected readonly initial = computed(() => [...this.name()][0]?.toUpperCase() ?? '');
  protected readonly sky = computed(() => {
    const sum = [...this.name()].reduce(
      (total, letter, index) => total + letter.codePointAt(0)! * (index + 1),
      0,
    );
    const [top, bottom] = SKIES[sum % SKIES.length];
    return `linear-gradient(${top}, ${bottom})`;
  });
}
