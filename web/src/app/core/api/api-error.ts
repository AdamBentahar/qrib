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

const BROKEN: ApiError = {
  code: 'broken',
  message: 'Something went wrong on our side. Try again in a moment.',
  details: {},
};

export function toApiError(error: unknown): ApiError {
  const response = error instanceof HttpErrorResponse ? error : null;
  if (isErrorBody(response?.error)) {
    return response.error.error;
  }
  // Without a status, nobody answered at all.
  return response?.status ? BROKEN : UNREACHABLE;
}

function isErrorBody(body: unknown): body is { error: ApiError } {
  return (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof (body.error as ApiError | null)?.message === 'string'
  );
}
