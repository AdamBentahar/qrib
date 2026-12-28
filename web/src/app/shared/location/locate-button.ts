import { Component, inject, input, output, signal } from '@angular/core';
import { ViewerLocation, ViewerPlace } from '../../core/location/viewer-location';
import { Icon } from '../icon/icon';

/** Asks the device where it is, and remembers the answer as the user's location. */
@Component({
  selector: 'app-locate-button',
  imports: [Icon],
  template: `
    <button type="button" [class]="'btn ' + look()" [disabled]="locating()" (click)="locate()">
      <app-icon class="me-2" name="locate" [class.searching]="locating()" />
      {{ locating() ? 'Finding you…' : 'Use my location' }}
    </button>
  `,
  styles: `
    .searching {
      animation: turn 1.2s linear infinite;
    }

    @keyframes turn {
      to {
        rotate: 360deg;
      }
    }
  `,
})
export class LocateButton {
  private readonly viewer = inject(ViewerLocation);

  /** Bootstrap button classes. */
  readonly look = input('btn-primary');

  readonly located = output<ViewerPlace>();
  /** What to tell the user when it did not work. Empty when a new attempt starts. */
  readonly problem = output<string>();

  protected readonly locating = signal(false);

  protected async locate(): Promise<void> {
    this.locating.set(true);
    this.problem.emit('');
    try {
      this.located.emit(await this.viewer.detect());
    } catch (error) {
      this.problem.emit((error as Error).message);
    } finally {
      this.locating.set(false);
    }
  }
}
