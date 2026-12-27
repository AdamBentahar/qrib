import { Pipe, PipeTransform } from '@angular/core';

const UNITS: readonly [Intl.RelativeTimeFormatUnit, seconds: number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
];

const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "just now", "35 minutes ago", "yesterday"... */
@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(isoDate: string, now = Date.now()): string {
    const seconds = (now - Date.parse(isoDate)) / 1_000;
    const unit = UNITS.find(([, size]) => seconds >= size);

    return unit ? formatter.format(-Math.floor(seconds / unit[1]), unit[0]) : 'just now';
  }
}
