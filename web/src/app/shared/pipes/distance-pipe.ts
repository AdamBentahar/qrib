import { Pipe, PipeTransform } from '@angular/core';

/** 347 becomes "350 m", 1465 "1.5 km" and 87213 "87 km". */
@Pipe({ name: 'distance' })
export class DistancePipe implements PipeTransform {
  transform(metres: number): string {
    const tens = Math.round(metres / 10) * 10;
    if (tens < 1_000) {
      return `${tens} m`;
    }
    const kilometres = metres / 1_000;
    return kilometres < 9.95
      ? `${Number(kilometres.toFixed(1))} km`
      : `${Math.round(kilometres)} km`;
  }
}
