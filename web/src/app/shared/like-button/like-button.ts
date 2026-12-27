import { Component, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-like-button',
  imports: [Icon],
  template: `
    <button
      type="button"
      class="btn btn-sm like"
      [class.liked]="liked()"
      [attr.aria-pressed]="liked()"
      [title]="liked() ? 'Remove from favorites' : 'Add to favorites'"
      (click)="toggled.emit()"
    >
      <app-icon [name]="liked() ? 'heart-fill' : 'heart'" />
      Like
      @if (count() > 0) {
        <span>{{ count() }}</span>
        <span class="visually-hidden">so far</span>
      }
    </button>
  `,
  styleUrl: './like-button.scss',
})
export class LikeButton {
  readonly liked = input.required<boolean>();
  readonly count = input.required<number>();

  readonly toggled = output();
}
