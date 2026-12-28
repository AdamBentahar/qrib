import { Component, computed, input } from '@angular/core';

const COLORS = [
  '#ffcb3d',
  '#ff9dbb',
  '#7fe0ba',
  '#9cc0ff',
  '#ffb07c',
  '#cdb4ff',
  '#7fdfe9',
  '#d3e36a',
] as const;
const EYES = [
  { rx: 2, ry: 2.8 },
  { rx: 2.4, ry: 2.4 },
  { rx: 1.8, ry: 3.4 },
] as const;
const MOUTHS = [
  'M15 25q5 5 10 0',
  'M14.5 24.5h11q-1 6-5.5 6t-5.5-6z',
  'M16 26q4 2.5 8 0',
  'M16 25q5 4.5 9-1',
] as const;

/**
 * A friendly face for someone, always the same for the same name. Decorative: their name is written
 * next to it, or is part of the name of what it stands on.
 */
@Component({
  selector: 'app-face',
  template: `
    @let look = face();
    <svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">
      <circle cx="20" cy="20" r="20" [attr.fill]="look.color" />
      <g [attr.transform]="look.transform" fill="#12143a">
        <g class="eyes">
          <ellipse cx="14" cy="17" [attr.rx]="look.eyes.rx" [attr.ry]="look.eyes.ry" />
          <ellipse cx="26" cy="17" [attr.rx]="look.eyes.rx" [attr.ry]="look.eyes.ry" />
        </g>
        <path
          [attr.d]="look.mouth"
          stroke="#12143a"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          [attr.fill]="look.isLaughing ? '#12143a' : 'none'"
        />
      </g>
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      flex: none;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 50%;
      overflow: hidden;
    }

    svg {
      display: block;
    }

    .eyes {
      animation: blink 6s infinite;
      transform-box: fill-box;
      transform-origin: center;
    }

    @keyframes blink {
      0%,
      96%,
      100% {
        transform: none;
      }

      98% {
        transform: scaleY(0.1);
      }
    }
  `,
})
export class Face {
  readonly name = input.required<string>();

  protected readonly face = computed(() => {
    const seed = hash(this.name());
    const mouth = MOUTHS[(seed >>> 5) % MOUTHS.length];

    return {
      color: COLORS[seed % COLORS.length],
      eyes: EYES[(seed >>> 3) % EYES.length],
      mouth,
      isLaughing: mouth.endsWith('z'),
      transform: `rotate(${((seed >>> 7) % 25) - 12} 20 20) translate(${((seed >>> 4) % 5) - 2} 0)`,
    };
  });
}

/** The start of FNV-1a, plus two: it gives the people of the demo a colour each. */
const SEED = 0x811c9dc7;

/** FNV-1a: small, and it spreads names that look alike. */
function hash(text: string): number {
  let value = SEED;
  for (const letter of text) {
    value = Math.imul(value ^ letter.codePointAt(0)!, 0x01000193);
  }
  return (value ^ (value >>> 13)) >>> 0;
}
