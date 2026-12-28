import { Component, input, output, signal } from '@angular/core';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-like-button',
  imports: [Icon],
  template: `
    <button
      type="button"
      class="like"
      [class.liked]="liked()"
      [class.bursting]="isBursting()"
      [attr.aria-pressed]="liked()"
      [title]="liked() ? 'Remove from favorites' : 'Add to favorites'"
      (click)="press()"
      (animationend)="isBursting.set(false)"
    >
      <span class="heart">
        <app-icon name="heart" [filled]="liked()" />
        @if (isBursting()) {
          @for (angle of sparks; track angle) {
            <i class="spark" [style.--angle]="angle + 'deg'"></i>
          }
        }
      </span>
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
  protected readonly isBursting = signal(false);
  protected readonly sparks = [0, 60, 120, 180, 240, 300];

  protected press(): void {
    this.isBursting.set(!this.liked());
    this.toggled.emit();
  }
}
