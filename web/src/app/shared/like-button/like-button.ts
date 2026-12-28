import { Component, input, output, signal } from '@angular/core';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-like-button',
  imports: [Icon],
  template: `
    <button
      type="button"
      [class.liked]="liked()"
      [class.beating]="isBeating()"
      [attr.aria-pressed]="liked()"
      [title]="liked() ? 'Remove from favorites' : 'Add to favorites'"
      (click)="press()"
      (animationend)="isBeating.set(false)"
    >
      <app-icon name="heart" [filled]="liked()" />
      <span class="visually-hidden">Like</span>&ngsp;
      @if (count() > 0) {
        <span>{{ count() }}</span>&ngsp;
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

  /** Only under a click: hearts that were liked before stay calm when a page opens. */
  protected readonly isBeating = signal(false);

  protected press(): void {
    this.isBeating.set(!this.liked());
    this.toggled.emit();
  }
}
