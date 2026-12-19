import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Flat, ResidentColors, SocietyData, Vehicle } from '../models/society.models';
import { ApiConfigService } from './api-config.service';
import { AuthService } from './auth.service';
import { seedData } from './seed-data';

interface SocietyEnvelope {
  data: SocietyData;
  revision: number;
  updatedAt: string;
}

interface SocietyWriteRequest {
  data: SocietyData;
  revision: number;
  passwordChanges?: Record<string, string>;
}

interface MemberVehiclesWriteRequest {
  revision: number;
  vehicles: Vehicle[];
}

const LEGACY_STORAGE_KEY = 'monica-society-data';

@Injectable({ providedIn: 'root' })
export class DataService {
  readonly data = signal<SocietyData>(this.emptyData());
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiConfigService);
  private readonly auth = inject(AuthService);
  private revision = 0;
  readonly visibleFlats = computed(() => {
    const flats = this.data().flats;
    const user = this.auth.user();
    if (user?.role !== 'member') return flats;

    const memberFlat = flats.find((flat) => flat.id === user.flatId);
    if (!memberFlat) return [];
    return flats.filter((flat) =>
      flat.phaseId === memberFlat.phaseId && flat.wingId === memberFlat.wingId,
    );
  });

  async load(): Promise<void> {
    try {
      this.applyEnvelope(await firstValueFrom(this.http.get<SocietyEnvelope>(this.api.apiUrl('society'))));
      this.removeLegacyPasswords();
    } catch (error) {
      if (!(error instanceof HttpErrorResponse) || error.status !== 404 || this.auth.user()?.role !== 'admin') {
        throw error;
      }

      const { data, passwordChanges } = this.getInitialData();
      let initialized: SocietyEnvelope;
      let migratedLegacyData = true;
      try {
        initialized = await firstValueFrom(this.http.post<SocietyEnvelope>(
          this.api.apiUrl('society/initialize'),
          { data, revision: 0, passwordChanges } satisfies SocietyWriteRequest,
        ));
      } catch (initializeError) {
        if (!(initializeError instanceof HttpErrorResponse) || initializeError.status !== 409) {
          throw initializeError;
        }
        initialized = await firstValueFrom(this.http.get<SocietyEnvelope>(this.api.apiUrl('society')));
        migratedLegacyData = false;
      }
      this.applyEnvelope(initialized);
      if (migratedLegacyData) localStorage.removeItem(LEGACY_STORAGE_KEY);
      else this.removeLegacyPasswords();
    }
  }

  async save(next: SocietyData, passwordChanges?: Record<string, string>): Promise<void> {
    const normalized = this.cleanData(structuredClone(next));
    const request: SocietyWriteRequest = {
      data: normalized,
      revision: this.revision,
      ...(passwordChanges && Object.keys(passwordChanges).length > 0 ? { passwordChanges } : {}),
    };
    try {
      const envelope = await firstValueFrom(this.http.put<SocietyEnvelope>(
        this.api.apiUrl('society'),
        request,
      ));
      this.applyEnvelope(envelope);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        await this.load();
      }
      throw error;
    }
  }

  async updateMyVehicles(vehicles: Vehicle[]): Promise<void> {
    const request: MemberVehiclesWriteRequest = { revision: this.revision, vehicles };
    try {
      const envelope = await firstValueFrom(this.http.put<SocietyEnvelope>(
        this.api.apiUrl('society/my-flat/vehicles'),
        request,
      ));
      this.applyEnvelope(envelope);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        await this.load();
      }
      throw error;
    }
  }

  async markNotificationRead(id: string): Promise<void> {
    await this.updateNotifications(`society/notifications/${encodeURIComponent(id)}/read`);
  }

  async markAllNotificationsRead(): Promise<void> {
    await this.updateNotifications('society/notifications/read-all');
  }

  async importJson(json: string): Promise<void> {
    const parsed = JSON.parse(json) as SocietyData & {
      memberAccounts?: Array<SocietyData['memberAccounts'][number] & { password?: string }>;
    };
    if (!parsed.societyName || !Array.isArray(parsed.phases) || !Array.isArray(parsed.wings) || !Array.isArray(parsed.flats)) {
      throw new Error('Invalid Monica Classic Apartment backup file.');
    }
    parsed.memberAccounts ??= [];
    parsed.notifications ??= [];
    if (!Array.isArray(parsed.memberAccounts) || !Array.isArray(parsed.notifications)) {
      throw new Error('Invalid resident accounts or notifications in Monica Classic Apartment backup file.');
    }

    const passwordChanges: Record<string, string> = {};
    for (const account of parsed.memberAccounts) {
      if (account.password) passwordChanges[account.id] = account.password;
      delete account.password;
    }
    parsed.residentColors = this.normalizeResidentColors(parsed.residentColors);
    await this.save(parsed, passwordChanges);
  }

  exportJson(): string {
    return JSON.stringify(this.data(), null, 2);
  }

  normalizeVehicleNumber(value: string): string {
    return value.toUpperCase().replace(/[\s-]/g, '');
  }

  findVehicle(query: string) {
    const normalized = this.normalizeVehicleNumber(query);
    if (!normalized) return [];
    return this.data().flats.filter((flat) =>
      flat.vehicles.some((vehicle) =>
        this.normalizeVehicleNumber(vehicle.vehicleNumber).includes(normalized),
      ),
    );
  }

  getResident(flat: Flat): string {
    return flat.isOwnerLiving ? flat.ownerName : flat.tenantName;
  }

  getPhone(flat: Flat): string {
    return flat.isOwnerLiving ? flat.ownerPhone : flat.tenantPhone;
  }

  private applyEnvelope(envelope: SocietyEnvelope): void {
    this.revision = envelope.revision;
    this.data.set(this.cleanData(envelope.data));
  }

  private async updateNotifications(path: string): Promise<void> {
    try {
      const envelope = await firstValueFrom(this.http.put<SocietyEnvelope>(
        this.api.apiUrl(path),
        {},
      ));
      this.applyEnvelope(envelope);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        await this.load();
      }
      throw error;
    }
  }

  private cleanData(data: SocietyData): SocietyData {
    data.memberAccounts ??= [];
    data.notifications ??= [];
    data.residentColors = this.normalizeResidentColors(data.residentColors);
    for (const flat of data.flats) {
      flat.ownerGender = flat.ownerGender?.trim() ?? '';
      flat.tenantGender = flat.tenantGender?.trim() ?? '';
    }
    for (const account of data.memberAccounts) {
      delete (account as SocietyData['memberAccounts'][number] & { password?: string }).password;
    }
    return data;
  }

  private emptyData(): SocietyData {
    return {
      societyName: 'Monica Classic Apartment',
      phases: [],
      wings: [],
      flats: [],
      memberAccounts: [],
      residentColors: structuredClone(seedData.residentColors),
      notifications: [],
    };
  }

  private getInitialData(): { data: SocietyData; passwordChanges: Record<string, string> } {
    const saved = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!saved) return { data: this.cleanData(structuredClone(seedData)), passwordChanges: {} };

    let data: SocietyData & {
      memberAccounts?: Array<SocietyData['memberAccounts'][number] & { password?: string }>;
    };
    try {
      data = JSON.parse(saved) as typeof data;
    } catch {
      throw new Error('Saved local society data is not valid JSON. Export a backup before continuing.');
    }

    if (!data.societyName || !Array.isArray(data.phases) || !Array.isArray(data.wings) || !Array.isArray(data.flats)) {
      throw new Error('Saved local society data is invalid. Export a backup before continuing.');
    }

    data.memberAccounts ??= [];
    data.notifications ??= [];
    if (!Array.isArray(data.memberAccounts) || !Array.isArray(data.notifications)) {
      throw new Error('Saved local accounts or notifications are invalid. Export a backup before continuing.');
    }

    const passwordChanges: Record<string, string> = {};
    for (const account of data.memberAccounts) {
      if (account.password) passwordChanges[account.id] = account.password;
      delete account.password;
    }

    return { data: this.cleanData(data), passwordChanges };
  }

  private removeLegacyPasswords(): void {
    const saved = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!saved) return;

    try {
      const legacy = JSON.parse(saved) as { memberAccounts?: Array<{ password?: string }> };
      for (const account of legacy.memberAccounts ?? []) delete account.password;
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));
    } catch {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  }

  private normalizeResidentColors(colors?: Partial<ResidentColors>): ResidentColors {
    const defaults = seedData.residentColors;
    const normalized = {
      owner: colors?.owner ?? defaults.owner,
      tenant: colors?.tenant ?? defaults.tenant,
    };
    const validColor = /^#[\da-f]{6}$/i;
    if (!validColor.test(normalized.owner) || !validColor.test(normalized.tenant)) {
      throw new Error('Resident colors must be valid six-digit hex colors.');
    }
    return normalized;
  }
}
