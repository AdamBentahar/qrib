import { Component, computed, input } from '@angular/core';
import { ICONS, IconName } from './icons';

/** A decorative icon, sized by the text around it. Always pair it with words. */
@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true">
      <path [attr.d]="path()" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      vertical-align: -0.125em;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();

  protected readonly path = computed(() => ICONS[this.name()]);
}
