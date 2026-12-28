import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Question } from '../../core/api/models';
import { DistanceChip } from '../distance/distance-chip';
import { Face } from '../face/face';
import { Icon } from '../icon/icon';
import { LikeButton } from '../like-button/like-button';
import { OnFootPipe } from '../pipes/on-foot-pipe';
import { TimeAgoPipe } from '../pipes/time-ago-pipe';

/** One question in a list: who asks, how far away, and what. */
@Component({
  selector: 'app-question-card',
  imports: [DistanceChip, Face, Icon, LikeButton, OnFootPipe, RouterLink, TimeAgoPipe],
  template: `
    @let item = question();
    @let walk = item.distanceM | onFoot;
    <article class="card" [class.waiting]="isWaiting()">
      <div class="who">
        <app-face [name]="item.author.name" />
        <p class="mb-0">
          <strong>{{ item.answering.reason === 'own_question' ? 'You' : item.author.name }}</strong>
          <span class="d-block detail">{{ item.createdAt | timeAgo }}</span>
        </p>
        <app-distance-chip
          class="ms-auto"
          [distanceM]="item.distanceM"
          [location]="item.location"
        />
      </div>

      <h2 dir="auto">
        <a class="stretched-link" [routerLink]="['/questions', item.id]">{{ item.title }}</a>
      </h2>
      <p class="excerpt" dir="auto">{{ item.content }}</p>

      <div class="foot">
        @if (item.answersCount > 0) {
          <span class="answers">
            <app-icon name="chat" />
            {{ item.answersCount === 1 ? '1 answer' : item.answersCount + ' answers' }}
          </span>
        } @else if (item.answering.allowed) {
          <span class="answers first">Be the first to answer</span>
        } @else {
          <span class="answers">No answer yet</span>
        }
        @if (item.placeName || walk) {
          <span class="place detail">
            @if (item.placeName) {
              <bdi>{{ item.placeName }}</bdi>
            } @else {
              {{ walk }}
            }
          </span>
        }
        <app-like-button
          class="like"
          [liked]="item.liked"
          [count]="item.likesCount"
          (toggled)="likeToggled.emit()"
        />
      </div>
    </article>
  `,
  styleUrl: './question-card.scss',
  host: { '[class.active]': 'active()' },
})
export class QuestionCard {
  readonly question = input.required<Question>();
  readonly active = input(false);

  readonly likeToggled = output();

  /** Whether the user could be the one who helps. */
  protected readonly isWaiting = computed(
    () => this.question().answersCount === 0 && this.question().answering.allowed,
  );
}
