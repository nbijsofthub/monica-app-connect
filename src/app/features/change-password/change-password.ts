import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { DataService } from '../../core/services/data.service';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="login-page">
      <section class="login-card password-change-card">
        <p class="eyebrow">Secure your account</p>
        <h1>Set a new password</h1>
        <p class="muted">Change your temporary password to continue to the resident portal.</p>

        <form (ngSubmit)="changePassword()" class="form-stack">
          <label>Current password
            <span class="login-password-field">
              <input [(ngModel)]="currentPassword" name="currentPassword" [type]="showCurrentPassword ? 'text' : 'password'" autocomplete="current-password" required>
              <button
                class="login-password-toggle"
                type="button"
                [attr.aria-label]="showCurrentPassword ? 'Hide current password' : 'Show current password'"
                [attr.aria-pressed]="showCurrentPassword"
                (click)="showCurrentPassword = !showCurrentPassword">
                @if (showCurrentPassword) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m3 3 18 18" />
                    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                    <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6 0 9.5 7 9.5 7a15.7 15.7 0 0 1-3.1 3.8" />
                    <path d="M6.6 6.6C3.9 8.4 2.5 12 2.5 12s3.5 7 9.5 7a9.9 9.9 0 0 0 3.4-.6" />
                  </svg>
                }
              </button>
            </span>
          </label>
          <label>New password
            <span class="login-password-field">
              <input [(ngModel)]="newPassword" name="newPassword" [type]="showNewPassword ? 'text' : 'password'" autocomplete="new-password" minlength="12" required>
              <button
                class="login-password-toggle"
                type="button"
                [attr.aria-label]="showNewPassword ? 'Hide new password' : 'Show new password'"
                [attr.aria-pressed]="showNewPassword"
                (click)="showNewPassword = !showNewPassword">
                @if (showNewPassword) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m3 3 18 18" />
                    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                    <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6 0 9.5 7 9.5 7a15.7 15.7 0 0 1-3.1 3.8" />
                    <path d="M6.6 6.6C3.9 8.4 2.5 12 2.5 12s3.5 7 9.5 7a9.9 9.9 0 0 0 3.4-.6" />
                  </svg>
                }
              </button>
            </span>
          </label>
          <label>Confirm new password
            <span class="login-password-field">
              <input [(ngModel)]="confirmPassword" name="confirmPassword" [type]="showConfirmPassword ? 'text' : 'password'" autocomplete="new-password" minlength="12" required>
              <button
                class="login-password-toggle"
                type="button"
                [attr.aria-label]="showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'"
                [attr.aria-pressed]="showConfirmPassword"
                (click)="showConfirmPassword = !showConfirmPassword">
                @if (showConfirmPassword) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m3 3 18 18" />
                    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                    <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6 0 9.5 7 9.5 7a15.7 15.7 0 0 1-3.1 3.8" />
                    <path d="M6.6 6.6C3.9 8.4 2.5 12 2.5 12s3.5 7 9.5 7a9.9 9.9 0 0 0 3.4-.6" />
                  </svg>
                }
              </button>
            </span>
          </label>
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button class="button primary login-button" type="submit" [disabled]="saving()">
            {{ saving() ? 'Updating password…' : 'Update password' }}
          </button>
        </form>
      </section>
    </main>
  `,
})
export class ChangePasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly data = inject(DataService);
  private readonly router = inject(Router);

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;
  readonly saving = signal(false);
  readonly error = signal('');

  async changePassword(): Promise<void> {
    this.error.set('');
    if (this.newPassword.length < 12) {
      this.error.set('Your new password must be at least 12 characters.');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.error.set('The new passwords do not match.');
      return;
    }

    this.saving.set(true);
    try {
      await this.auth.changePassword(this.currentPassword, this.newPassword);
      await this.data.load();
      await this.router.navigate(['/dashboard']);
    } catch (error) {
      this.error.set(this.errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) return 'The current password is incorrect.';
      if (error.status === 0) return 'Could not reach the society server. Check your connection and try again.';
      if (typeof error.error?.message === 'string') return error.error.message;
      if (error.error?.errors) {
        return Object.values(error.error.errors as Record<string, string[]>).flat().join(' ');
      }
    }
    return error instanceof Error ? error.message : 'Unable to update your password.';
  }
}
