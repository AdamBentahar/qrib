import { FieldTree, FormSubmitOptions, ValidationError } from '@angular/forms/signals';
import { ApiError, toApiError } from '../../core/api/api-error';

/**
 * How every form of the app is submitted: runs the request when the form is valid and shows what
 * the API has to say about it, or takes the user to the first field to correct.
 */
export function submitWith<T extends object>(
  request: () => Promise<unknown>,
): FormSubmitOptions<T, unknown> {
  return {
    action: async (form) => {
      try {
        await request();
        return undefined;
      } catch (error) {
        return toFormErrors(form, toApiError(error));
      }
    },
    onInvalid: (form) => form().errorSummary()[0]?.fieldTree().focusBoundControl(),
  };
}

/** Puts the messages of the API next to the fields they are about. */
export function toFormErrors<T extends object>(
  form: FieldTree<T>,
  error: ApiError,
): ValidationError.WithOptionalFieldTree[] {
  const fields = form as unknown as Record<string, FieldTree<unknown> | undefined>;
  const fieldErrors = Object.entries(error.details).flatMap(([attribute, [message]]) => {
    const fieldTree = fields[attribute];
    return fieldTree ? [{ kind: 'server', message, fieldTree }] : [];
  });

  return fieldErrors.length > 0 ? fieldErrors : [{ kind: 'server', message: error.message }];
}
