import { Injectable, effect, signal } from '@angular/core';

/**
 * How much a device can draw while it moves:
 * - `full`: a sharp city, flights and frosted glass
 * - `light`: the same with fewer pixels, and glass that needs no blur
 * - `still`: no flights at all, for computers that draw without a graphics chip
 */
export type Detail = 'full' | 'light' | 'still';

const LEVELS: readonly Detail[] = ['full', 'light', 'still'];
const KEY = 'qrib.detail';
/** Scrolling under a thumb is worth more there than glass that nobody has asked for. */
const PHONE = '(pointer: coarse) and (max-width: 767.98px)';
/** A slow day is not a slow device: it gets another chance after a week. */
const REMEMBERED_MS = 7 * 24 * 3_600_000;

/** Starts beautiful, and gives up what this device cannot draw smoothly. */
@Injectable({ providedIn: 'root' })
export class DeviceDetail {
  private readonly current = signal<Detail>(
    remembered() ?? (matchMedia(PHONE).matches ? 'light' : 'full'),
  );

  readonly level = this.current.asReadonly();

  constructor() {
    // For the styles, see _tokens.scss.
    effect(() => (document.documentElement.dataset['detail'] = this.current()));
  }

  /** One step down, or straight to the given level. Never back up during a visit. */
  lower(to?: Detail): void {
    const now = LEVELS.indexOf(this.current());
    const next = to ? LEVELS.indexOf(to) : now + 1;
    if (next > now && next < LEVELS.length) {
      this.current.set(LEVELS[next]);
      try {
        localStorage.setItem(KEY, JSON.stringify({ level: LEVELS[next], at: Date.now() }));
      } catch {
        // Private windows can refuse. It will be found out again next time.
      }
    }
  }
}

function remembered(): Detail | null {
  try {
    const { level, at } = JSON.parse(localStorage.getItem(KEY) ?? '{}') as {
      level?: Detail;
      at?: number;
    };
    return level && LEVELS.includes(level) && Date.now() - (at ?? 0) < REMEMBERED_MS ? level : null;
  } catch {
    return null;
  }
}
