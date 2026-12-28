import { Pipe, PipeTransform } from '@angular/core';

/** Closer than this, people are already there. */
const HERE_M = 25;
/** Further than this, people take a taxi or a tram. */
const WALKABLE_M = 3_000;
const METRES_PER_MINUTE = 80;
/** Streets are rarely straight: walking takes about this much more than the distance suggests. */
const DETOUR = 1.3;

/** An estimate such as "9 min walk", or null when it is too far to walk. */
@Pipe({ name: 'onFoot' })
export class OnFootPipe implements PipeTransform {
  transform(metres: number | null): string | null {
    if (metres === null || metres < HERE_M || metres > WALKABLE_M) {
      return null;
    }
    return `${Math.max(1, Math.round((metres * DETOUR) / METRES_PER_MINUTE))} min walk`;
  }
}
