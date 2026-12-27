import { HttpErrorResponse } from '@angular/common/http';

/** The shape of every error the API returns, see docs/API.md. */
export interface ApiError {
  code: string;
  message: string;
  /** Validation messages by attribute, in the API's snake_case. */
  details: Record<string, string[]>;
}

const UNREACHABLE: ApiError = {
  code: 'unreachable',
  message: 'Qrib cannot be reached. Check your connection, then try again.',
  details: {},
};

export function toApiError(error: unknown): ApiError {
  const body: unknown = error instanceof HttpErrorResponse ? error.error : null;

  return isErrorBody(body) ? body.error : UNREACHABLE;
}

function isErrorBody(body: unknown): body is { error: ApiError } {
  return (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof (body.error as ApiError | null)?.message === 'string'
  );
}
