import { Component, inject, input, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../../core/auth/auth';
import { Field } from '../../shared/field/field';
import { FormError } from '../../shared/field/form-error';
import { submitWith } from '../../shared/field/form-submission';
import { WelcomeLayout } from './welcome-layout';

@Component({
  selector: 'app-sign-in-page',
  imports: [Field, FormError, FormField, FormRoot, RouterLink, WelcomeLayout],
  templateUrl: './sign-in-page.html',
})
export class SignInPage {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  /** From the query string: the page the visitor was on their way to. */
  readonly returnTo = input('/');

  private readonly credentials = signal({ email: '', password: '' });

  protected readonly form = form(
    this.credentials,
    ({ email, password }) => {
      required(email, { message: 'Enter your email.' });
      required(password, { message: 'Enter your password.' });
    },
    { submission: submitWith(() => this.signIn()) },
  );

  private async signIn(): Promise<void> {
    await firstValueFrom(this.auth.signIn(this.credentials()));
    await this.router.navigateByUrl(this.returnTo() || '/');
  }
}
