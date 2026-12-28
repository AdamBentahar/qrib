import { HttpErrorResponse } from '@angular/common/http';
import { toApiError } from './api-error';

describe('toApiError', () => {
  it('passes on what the API says', () => {
    const error = { code: 'too_far', message: 'Only people close to this place can answer.' };
    const response = new HttpErrorResponse({ status: 403, error: { error } });
    expect(toApiError(response)).toEqual(error);
  });

  it('does not blame the connection when the server fails', () => {
    const response = new HttpErrorResponse({ status: 500, error: '<h1>Oops</h1>' });
    expect(toApiError(response).code).toBe('broken');
  });

  it('knows when nobody answered', () => {
    expect(toApiError(new HttpErrorResponse({ status: 0 })).code).toBe('unreachable');
    expect(toApiError(new Error('offline')).code).toBe('unreachable');
  });
});
