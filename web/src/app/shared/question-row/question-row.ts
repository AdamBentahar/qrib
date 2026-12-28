import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Question } from '../../core/api/models';
import { Avatar } from '../avatar/avatar';
import { DistanceChip } from '../distance/distance-chip';
import { LikeButton } from '../like-button/like-button';

/** One question in a list: what, how far, and whether it still needs someone. */
@Component({
  selector: 'app-question-row',
  imports: [Avatar, DistanceChip, LikeButton, RouterLink],
  template: `
    @let item = question();
    <article>
      <app-avatar [name]="item.author.name" />
      <div class="text">
        <h2 dir="auto">
          <a [routerLink]="['/questions', item.id]">{{ item.title }}</a>
        </h2>
        <p class="where">
          <app-distance-chip [distanceM]="item.distanceM" [location]="item.location" />
          @if (item.placeName) {
            <bdi>{{ item.placeName }}</bdi>
          }
        </p>
        @if (item.answersCount > 0) {
          <p>{{ item.answersCount === 1 ? '1 answer' : item.answersCount + ' answers' }}</p>
        } @else if (item.answering.allowed) {
          <p class="first">Be the first to answer</p>
        } @else {
          <p>No answer yet</p>
        }
      </div>
      <app-like-button
        [liked]="item.liked"
        [count]="item.likesCount"
        (toggled)="likeToggled.emit()"
      />
    </article>
  `,
  styleUrl: './question-row.scss',
  host: { '[class.active]': 'active()' },
})
export class QuestionRow {
  readonly question = input.required<Question>();
  readonly active = input(false);

  readonly likeToggled = output();
}
