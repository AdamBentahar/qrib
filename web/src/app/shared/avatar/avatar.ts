import { Component, computed, input } from '@angular/core';

const LOOKS = ['enamel', 'palm', 'bougainvillea', 'ink'] as const;

/** The initial of someone, always in the same colour. Decorative: their name is written next to it. */
@Component({
  selector: 'app-avatar',
  template: `<span aria-hidden="true">{{ initial() }}</span>`,
  styles: `
    :host {
      display: inline-grid;
      flex: none;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 50%;
      color: var(--qrib-white);
      font-size: 1.1875rem;
      font-weight: 800;
      line-height: 1;
      place-items: center;
    }

    span {
      translate: 0 0.0625rem;
    }
  `,
  host: { '[style.background]': 'background()' },
})
export class Avatar {
  readonly name = input.required<string>();

  protected readonly initial = computed(() => [...this.name()][0].toUpperCase());
  protected readonly background = computed(() => {
    const sum = [...this.name()].reduce((total, letter) => total + letter.codePointAt(0)!, 0);
    return `var(--qrib-${LOOKS[sum % LOOKS.length]})`;
  });
}
