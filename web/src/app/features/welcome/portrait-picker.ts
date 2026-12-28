import { Component, model, signal } from '@angular/core';
import { Avatar, PORTRAITS } from '../../shared/avatar/avatar';
import { Icon } from '../../shared/icon/icon';

const SHOWN = 5;

/** Lets someone choose who they are on the map. One is always chosen: nobody has to. */
@Component({
  selector: 'app-portrait-picker',
  imports: [Avatar, Icon],
  template: `
    <fieldset>
      <legend class="form-label">Your portrait</legend>
      <div class="faces">
        @for (option of options(); track option) {
          <label>
            <input
              type="radio"
              name="portrait"
              class="visually-hidden"
              [checked]="option === portrait()"
              (change)="portrait.set(option)"
            />
            <app-avatar [portrait]="option" />
            <span class="visually-hidden">Portrait {{ option + 1 }}</span>
          </label>
        }
        <button type="button" class="btn btn-quiet" title="Show others" (click)="shuffle()">
          <app-icon name="shuffle" /><span class="visually-hidden">Show others</span>
        </button>
      </div>
    </fieldset>
  `,
  styleUrl: './portrait-picker.scss',
})
export class PortraitPicker {
  readonly portrait = model.required<number>();

  protected readonly options = signal(draw());

  constructor() {
    queueMicrotask(() => this.portrait.set(this.options()[0]));
  }

  protected shuffle(): void {
    this.options.set(draw(this.options()));
    this.portrait.set(this.options()[0]);
  }
}

/** A few portraits at random, other than those that have just been seen. */
function draw(seen: readonly number[] = []): number[] {
  const left = Array.from({ length: PORTRAITS }, (_, index) => index).filter(
    (index) => !seen.includes(index),
  );
  return Array.from(
    { length: SHOWN },
    () => left.splice(Math.floor(Math.random() * left.length), 1)[0],
  );
}
