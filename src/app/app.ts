import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { DataService } from './core/services/data.service';

@Component({
  imports: [FormsModule, RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  readonly auth = inject(AuthService);
  private data = inject(DataService);
  private router = inject(Router);
  readonly profileMenuOpen = signal(false);
  readonly notificationsOpen = signal(false);
  readonly profileDialogOpen = signal(false);
  readonly profileError = signal('');
  readonly actionError = signal('');
  profileName = '';
  profilePhone = '';

  readonly userNotifications = computed(() => {
    const user = this.auth.user();
    if (!user) return [];
    return this.data.data().notifications
      .filter((notification) => notification.targetUsername.toLowerCase() === user.username.toLowerCase())
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  });

  readonly unreadCount = computed(() => this.userNotifications().filter((notification) => !notification.read).length);

  toggleNotifications(): void {
    this.notificationsOpen.update((open) => !open);
    this.profileMenuOpen.set(false);
  }

  closeNotifications(): void {
    this.notificationsOpen.set(false);
  }

  toggleProfileMenu(): void {
    this.profileMenuOpen.update((open) => !open);
    this.notificationsOpen.set(false);
  }

  closeMenus(): void {
    this.profileMenuOpen.set(false);
    this.notificationsOpen.set(false);
  }

  openProfile(): void {
    const user = this.auth.user();
    if (!user) return;
    this.profileName = user.displayName || user.residentName || user.username;
    this.profilePhone = user.phone ?? '';
    this.profileError.set('');
    this.closeMenus();
    this.profileDialogOpen.set(true);
  }

  closeProfile(): void {
    this.profileDialogOpen.set(false);
    this.profileError.set('');
  }

  async saveProfile(): Promise<void> {
    try {
      await this.auth.updateProfile(this.profileName, this.profilePhone);
      await this.data.load();
      this.closeProfile();
    } catch (error) {
      this.profileError.set(this.errorMessage(error, 'Unable to save profile.'));
    }
  }

  async markNotificationRead(id: string): Promise<void> {
    this.actionError.set('');
    try {
      await this.data.markNotificationRead(id);
    } catch (error) {
      this.actionError.set(this.errorMessage(error, 'Could not save notification changes.'));
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    this.actionError.set('');
    try {
      await this.data.markAllNotificationsRead();
    } catch (error) {
      this.actionError.set(this.errorMessage(error, 'Could not save notification changes.'));
    }
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (typeof error.error?.message === 'string') return error.error.message;
      if (error.error?.errors) return Object.values(error.error.errors as Record<string, string[]>).flat().join(' ');
      if (error.status === 0) return 'Could not reach the society server.';
    }
    return error instanceof Error ? error.message : fallback;
  }

  initials(name: string): string {
    return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'M';
  }

  formatNotificationDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
  }

  logout(): void {
    this.closeMenus();
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
