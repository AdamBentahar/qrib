import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { form, required, submit } from '@angular/forms/signals';
import { submitWith } from './form-submission';

describe('submitWith', () => {
  const request = vi.fn<() => Promise<void>>();

  function createForm(email: string) {
    const model = signal({ email });
    return TestBed.runInInjectionContext(() =>
      form(model, (user) => required(user.email), {
        submission: submitWith(request),
      }),
    );
  }

  const failure = (details: Record<string, string[]>) =>
    new HttpErrorResponse({
      error: { error: { code: 'invalid', message: 'Check this.', details } },
    });

  beforeEach(() => {
    request.mockReset();
  });

  it('does not send an invalid form', async () => {
    await submit(createForm(''));

    expect(request).not.toHaveBeenCalled();
  });

  it('shows a server message next to its field', async () => {
    request.mockRejectedValue(failure({ email: ['Email is already taken'] }));
    const user = createForm('amine@example.com');

    await submit(user);

    expect(user.email().errors()[0].message).toBe('Email is already taken');
    expect(user().errors()).toEqual([]);
  });

  it('shows a message that is about no field on the form itself', async () => {
    request.mockRejectedValue(failure({}));
    const user = createForm('amine@example.com');

    await submit(user);

    expect(user().errors()[0].message).toBe('Check this.');
  });
});
