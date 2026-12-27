import { Component, computed, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

/** Label, hint and error around a form control, which is projected as content. */
@Component({
  selector: 'app-field',
  template: `
    <label class="form-label" [for]="controlId()">
      {{ label() }}
      @if (optional()) {
        <span class="fw-normal text-body-secondary">(optional)</span>
      }
    </label>
    <ng-content />
    <div [id]="controlId() + '-help'">
      @if (error(); as message) {
        <div class="invalid-feedback d-block">{{ message }}</div>
      } @else if (hint()) {
        <div class="form-text">{{ hint() }}</div>
      }
    </div>
  `,
  host: { class: 'd-block mb-3' },
})
export class Field {
  readonly label = input.required<string>();
  /** The id of the projected control, which should point back with aria-describedby="<id>-help". */
  readonly controlId = input.required<string>();
  readonly field = input.required<FieldTree<unknown>>();
  readonly hint = input('');
  readonly optional = input(false);

  protected readonly error = computed(() => {
    const state = this.field()();
    return state.touched() ? state.errors()[0]?.message : undefined;
  });
}
