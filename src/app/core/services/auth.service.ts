import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthUser } from '../models/society.models';
import { ApiConfigService } from './api-config.service';

interface LoginResponse {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

interface ProfileUpdate {
  displayName: string;
  phone: string;
}

interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}

const TOKEN_KEY = 'monica-auth-token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<AuthUser | null>(null);
  readonly connectionError = signal('');
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiConfigService);

  async initialize(): Promise<void> {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    try {
      const user = await firstValueFrom(this.http.get<AuthUser>(this.api.apiUrl('auth/me')));
      this.user.set(user);
      this.connectionError.set('');
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.logout();
        return;
      }

      this.connectionError.set(this.getErrorMessage(error, 'Could not connect to the society server.'));
    }
  }

  async login(username: string, password: string): Promise<void> {
    const response = await firstValueFrom(this.http.post<LoginResponse>(
      this.api.apiUrl('auth/login'),
      { username: username.trim(), password },
    ));
    localStorage.setItem(TOKEN_KEY, response.token);
    this.user.set(response.user);
    this.connectionError.set('');
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.user.set(null);
  }

  async updateProfile(displayName: string, phone: string): Promise<void> {
    const user = await firstValueFrom(this.http.put<AuthUser>(
      this.api.apiUrl('auth/profile'),
      { displayName: displayName.trim(), phone: phone.trim() } satisfies ProfileUpdate,
    ));
    this.user.set(user);
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const user = await firstValueFrom(this.http.put<AuthUser>(
      this.api.apiUrl('auth/password'),
      { currentPassword, newPassword } satisfies PasswordChange,
    ));
    this.user.set(user);
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Could not reach the society server. Check your connection and API address.';
    }
    if (error instanceof HttpErrorResponse && error.status >= 500) {
      return 'The society server encountered an error. Please try again later.';
    }
    return error instanceof Error ? error.message : fallback;
  }
}
