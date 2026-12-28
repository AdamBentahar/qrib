import { Component, computed, input } from '@angular/core';
import { ICONS, IconName } from './icons';

/** A decorative icon, sized by the text around it. Always pair it with words. */
@Component({
  selector: 'app-icon',
  template: `
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      [attr.fill]="filled() ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="2.25"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path [attr.d]="path()" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      font-size: 1.25em;
      vertical-align: -0.2em;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly filled = input(false);

  protected readonly path = computed(() => ICONS[this.name()]);
}
