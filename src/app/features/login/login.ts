import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { DataService } from '../../core/services/data.service';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="login-page">
      <section class="login-shell">
        <aside class="login-showcase">
          <div class="showcase-brand"><span class="brand-mark">M</span><strong>Monica Classic</strong></div>
          <div class="showcase-copy">
            <p class="eyebrow light">Resident portal</p>
            <h2>Your society,<br>at a glance.</h2>
            <p>Find residents and vehicles quickly, and keep every apartment detail organized.</p>
          </div>
          <div class="showcase-illustration" aria-hidden="true">
            <div class="building">
              @for (floor of [1,2,3,4]; track floor) {
                <div class="building-floor"><span></span><span></span><span></span><span></span></div>
              }
            </div>
          </div>
        </aside>

        <section class="login-card">
          <p class="eyebrow">Welcome back</p>
          <h1>Sign in to your account</h1>
          <p class="muted login-subtitle">Sign in with the account provided by your society administrator.</p>

          <form (ngSubmit)="login()" class="form-stack">
            <label>Username
              <input [(ngModel)]="username" name="username" autocomplete="username" placeholder="Enter username">
            </label>
            <label>Password
              <span class="login-password-field">
                <input [(ngModel)]="password" name="password" [type]="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="Enter password">
                <button
                  class="login-password-toggle"
                  type="button"
                  [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                  [attr.aria-pressed]="showPassword"
                  (click)="showPassword = !showPassword">
                  @if (showPassword) {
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
            @if (error()) { <p class="error">{{ error() }}</p> }
            @else if (auth.connectionError()) { <p class="error">{{ auth.connectionError() }}</p> }
            <button class="button primary login-button" type="submit">Sign in</button>
          </form>

          <p class="login-help">Need access? Contact your society administrator.</p>
        </section>
      </section>
    </main>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private data = inject(DataService);
  private router = inject(Router);
  username = '';
  password = '';
  showPassword = false;
  error = signal('');

  async login(): Promise<void> {
    this.error.set('');
    try {
      await this.auth.login(this.username, this.password);
      if (this.auth.user()?.mustChangePassword) {
        await this.router.navigate(['/change-password']);
      } else {
        await this.data.load();
        await this.router.navigate(['/dashboard']);
      }
    } catch (error) {
      this.auth.logout();
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.error.set('Invalid username or password.');
      } else if (error instanceof HttpErrorResponse && error.status === 0) {
        this.error.set('Could not reach the society server. Check your connection and API address.');
      } else if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
        this.error.set(error.error.message);
      } else {
        this.error.set(error instanceof Error ? error.message : 'Unable to sign in.');
      }
    }
  }
}
