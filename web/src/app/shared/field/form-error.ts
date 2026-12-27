import { Component, computed, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

/** What went wrong with a form as a whole, as opposed to one of its fields. */
@Component({
  selector: 'app-form-error',
  template: `
    @if (message(); as text) {
      <div class="alert alert-danger" role="alert">{{ text }}</div>
    }
  `,
})
export class FormError {
  readonly form = input.required<FieldTree<unknown>>();

  protected readonly message = computed(() => this.form()().errors()[0]?.message);
}
