import { Component, computed, inject, input } from '@angular/core';
import { AppSettings } from '../../core/settings/app-settings';
import { Icon } from '../icon/icon';
import { DistancePipe } from '../pipes/distance-pipe';

/** How much of the scale stands for the distance at which people can answer. */
const REACH_PERCENT = 68;

/** Shows where the user stands compared to how close people have to be to answer. */
@Component({
  selector: 'app-answer-range',
  imports: [DistancePipe, Icon],
  templateUrl: './answer-range.html',
  styleUrl: './answer-range.scss',
})
export class AnswerRange {
  protected readonly radiusKm = inject(AppSettings).value().answerRadiusKm;

  readonly distanceM = input.required<number>();

  protected readonly isClose = computed(() => this.distanceM() <= this.radiusKm * 1_000);
  /** To scale up to the limit, then squeezed: 11 km and 900 km both have to fit. */
  protected readonly position = computed(() => {
    const ratio = this.distanceM() / (this.radiusKm * 1_000);
    return ratio <= 1
      ? ratio * REACH_PERCENT
      : REACH_PERCENT + (100 - REACH_PERCENT) * (0.8 - 0.5 / ratio);
  });
  protected readonly reach = REACH_PERCENT;
}
