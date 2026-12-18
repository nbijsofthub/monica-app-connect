import { Injectable, signal } from '@angular/core';
import { AuthUser } from '../models/society.models';
import { DataService } from './data.service';
import { inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<AuthUser | null>(this.restoreUser());
  private data = inject(DataService);

  login(username: string, password: string): boolean {
    const normalized = username.trim().toLowerCase();
    let user: AuthUser | null = null;
    if (normalized === 'admin' && password === 'admin123') {
      user = { username: 'admin', role: 'admin', displayName: 'Administrator' };
    } else {
      const account = this.data.data().memberAccounts.find((item) =>
        item.active &&
        item.username.trim().toLowerCase() === normalized &&
        item.password === password,
      );
      if (account) {
        user = {
          username: account.username,
          role: 'member',
          flatId: account.flatId,
          residentName: account.residentName,
          displayName: account.residentName,
          phone: account.phone,
        };
      } else if (normalized === 'member' && password === 'member123') {
        user = { username: 'member', role: 'member', displayName: 'Resident Member' };
      }
    }
    if (!user) return false;
    localStorage.setItem('monica-auth', JSON.stringify(user));
    this.user.set(user);
    return true;
  }

  logout(): void {
    localStorage.removeItem('monica-auth');
    this.user.set(null);
  }

  updateProfile(displayName: string, phone: string): void {
    const current = this.user();
    if (!current) throw new Error('You must be signed in to edit your profile.');

    const name = displayName.trim();
    if (!name) throw new Error('Name is required.');

    const nextUser: AuthUser = {
      ...current,
      displayName: name,
      phone: phone.trim(),
      ...(current.role === 'member' ? { residentName: name } : {}),
    };

    if (current.role === 'member') {
      const next = structuredClone(this.data.data());
      const account = next.memberAccounts.find((item) =>
        item.username.toLowerCase() === current.username.toLowerCase(),
      );
      if (account) {
        account.residentName = name;
        account.phone = phone.trim();
        const flat = next.flats.find((item) => item.id === account.flatId);
        if (flat && account.residentType === 'Owner') {
          flat.ownerName = name;
          flat.ownerPhone = phone.trim();
        } else if (flat && account.residentType === 'Tenant') {
          flat.tenantName = name;
          flat.tenantPhone = phone.trim();
        }
        this.data.save(next);
      }
    }

    localStorage.setItem('monica-auth', JSON.stringify(nextUser));
    this.user.set(nextUser);
  }

  private restoreUser(): AuthUser | null {
    try {
      const value = localStorage.getItem('monica-auth');
      return value ? (JSON.parse(value) as AuthUser) : null;
    } catch {
      return null;
    }
  }
}
