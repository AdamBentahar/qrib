import { Component } from '@angular/core';

/** A Q that is a speech bubble, and that looks back at you. */
@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 40 40" width="1em" height="1em" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20 2a18 18 0 1 0 8.6 33.800c2.3 1.3 5 2.1 8 2.1.9 0 1.3-1 .7-1.7-1.5-1.7-2.6-3.8-3-5.900A18 18 0 0 0 20 2z"
      />
      <g fill="var(--logo-face, #fff)">
        <ellipse cx="14.5" cy="17.5" rx="2.3" ry="3.2" />
        <ellipse cx="25.5" cy="17.5" rx="2.3" ry="3.2" />
        <path
          d="M14.5 24.500q5.5 5 11 0"
          fill="none"
          stroke="var(--logo-face, #fff)"
          stroke-width="2.4"
          stroke-linecap="round"
        />
      </g>
    </svg>
    <span>Qrib</span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 0.25em;
      font-size: 1.75rem;
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 1;
    }

    svg {
      font-size: 1.25em;
    }
  `,
})
export class Logo {}
