import { Component } from '@angular/core';

/** A Q that is a speech bubble, with a place at its heart. */
@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 40 40" width="1em" height="1em" aria-hidden="true">
      <path
        fill="currentColor"
        fill-rule="evenodd"
        d="M20 3a17 17 0 1 0 8.3 31.8c2.4 1.4 5 2.2 7.9 2.2.8 0 1.2-.9.6-1.5-1.5-1.7-2.6-3.7-3-5.800A17 17 0 0 0 20 3zm0 10.500a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z"
      />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      font-size: 1.5rem;
    }
  `,
})
export class Logo {}
