import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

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
          <p class="muted login-subtitle">Use your assigned society credentials.</p>

          <form (ngSubmit)="login()" class="form-stack">
            <label>Username
              <input [(ngModel)]="username" name="username" autocomplete="username" placeholder="Enter username">
            </label>
            <label>Password
              <input [(ngModel)]="password" name="password" type="password" autocomplete="current-password" placeholder="Enter password">
            </label>
            @if (error()) { <p class="error">{{ error() }}</p> }
            <button class="button primary login-button" type="submit">Sign in</button>
          </form>

          <div class="login-divider"><span>Demo access</span></div>
          <div class="demo-credentials">
            <button type="button" (click)="fill('admin', 'admin123')"><strong>Administrator</strong><span>admin / admin123</span></button>
            <button type="button" (click)="fill('member', 'member123')"><strong>Resident member</strong><span>member / member123</span></button>
          </div>
        </section>
      </section>
    </main>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  username = '';
  password = '';
  error = signal('');

  fill(username: string, password: string): void {
    this.username = username;
    this.password = password;
  }

  login(): void {
    if (!this.auth.login(this.username, this.password)) {
      this.error.set('Invalid username or password.');
      return;
    }
    this.error.set('');
    this.router.navigate(['/dashboard']);
  }
}
