import { SchemaPath, required, validate } from '@angular/forms/signals';

/** Like `required`, but spaces are not an answer. */
export function filledIn(path: SchemaPath<string>, message: string): void {
  required(path, { message });
  validate(path, ({ value }) =>
    value() !== '' && value().trim() === '' ? { kind: 'blank', message } : undefined,
  );
}
