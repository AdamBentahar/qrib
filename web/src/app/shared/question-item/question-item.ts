import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Question } from '../../core/api/models';
import { SharedPlate } from '../distance-plate/shared-plate';
import { DistancePlate } from '../distance-plate/distance-plate';
import { Icon } from '../icon/icon';
import { LikeButton } from '../like-button/like-button';
import { OnFootPipe } from '../pipes/on-foot-pipe';
import { TimeAgoPipe } from '../pipes/time-ago-pipe';

/** One question in a list, led by its distance. */
@Component({
  selector: 'app-question-item',
  imports: [DistancePlate, Icon, LikeButton, OnFootPipe, RouterLink, TimeAgoPipe],
  templateUrl: './question-item.html',
  styleUrl: './question-item.scss',
  host: { '[class.active]': 'active()' },
})
export class QuestionItem {
  protected readonly sharedPlate = inject(SharedPlate);

  readonly question = input.required<Question>();
  readonly active = input(false);
  /** Leaves the content out, where room is scarce. */
  readonly compact = input(false);

  readonly likeToggled = output();

  protected readonly isTooFar = computed(() => this.question().answering.reason === 'too_far');
  protected readonly plateName = computed(() => this.sharedPlate.nameFor(this.question().id));
}
