import { Component, inject, input, signal } from '@angular/core';
import {
  FormField,
  FormRoot,
  email,
  form,
  maxLength,
  minLength,
  required,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../../core/auth/auth';
import { Field } from '../../shared/field/field';
import { FormError } from '../../shared/field/form-error';
import { submitWith } from '../../shared/field/form-submission';
import { PortraitPicker } from './portrait-picker';
import { WelcomeLayout } from './welcome-layout';

@Component({
  selector: 'app-sign-up-page',
  imports: [Field, FormError, FormField, FormRoot, PortraitPicker, RouterLink, WelcomeLayout],
  templateUrl: './sign-up-page.html',
})
export class SignUpPage {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  /** From the query string: the page the visitor was on their way to. */
  readonly returnTo = input('/');

  private readonly registration = signal({ email: '', password: '', name: '', portrait: 0 });

  protected readonly form = form(
    this.registration,
    (user) => {
      required(user.email, { message: 'Enter your email.' });
      email(user.email, { message: 'Enter an email like name@example.com.' });
      required(user.password, { message: 'Choose a password.' });
      minLength(user.password, 8, { message: 'Use at least 8 characters.' });
      maxLength(user.name, 40, { message: 'Keep it under 40 characters.' });
    },
    { submission: submitWith(() => this.signUp()) },
  );

  private async signUp(): Promise<void> {
    await firstValueFrom(this.auth.signUp(this.registration()));
    await this.router.navigateByUrl(this.returnTo() || '/');
  }
}
