import { Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { fromEvent, map, startWith } from 'rxjs';

/** Follows the appearance of the system, which can change with the time of day. */
export function prefersDark(): Signal<boolean> {
  const query = matchMedia('(prefers-color-scheme: dark)');

  return toSignal(
    fromEvent(query, 'change').pipe(
      startWith(null),
      map(() => query.matches),
    ),
    { requireSync: true },
  );
}
