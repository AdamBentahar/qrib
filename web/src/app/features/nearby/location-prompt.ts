import { Component, output, signal } from '@angular/core';
import { LocateButton } from '../../shared/location/locate-button';

/** Asks for a location before anything can be sorted by distance, and says why. */
@Component({
  selector: 'app-location-prompt',
  imports: [LocateButton],
  template: `
    <div class="container prompt">
      <h1>Where are you right now?</h1>
      <p class="fs-5">
        Qrib sorts questions by how far they are from you, and lets you answer the ones close by.
        Your exact position is never shown to anyone.
      </p>
      <div class="d-flex flex-wrap gap-2">
        <app-locate-button (problem)="problem.set($event)" />
        <button type="button" class="btn btn-outline-primary" (click)="chooseRequested.emit()">
          Choose a place
        </button>
      </div>
      @if (problem()) {
        <div class="alert alert-danger mt-3" role="alert">{{ problem() }}</div>
      }
    </div>
  `,
  styles: `
    .prompt {
      max-width: var(--qrib-reading-width);
      padding-block: clamp(2rem, 12vh, 7rem);
    }
  `,
})
export class LocationPrompt {
  readonly chooseRequested = output();

  protected readonly problem = signal('');
}
