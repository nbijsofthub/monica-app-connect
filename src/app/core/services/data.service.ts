import { Injectable, signal } from '@angular/core';
import { Flat, ResidentColors, SocietyData } from '../models/society.models';
import { seedData } from './seed-data';

const STORAGE_KEY = 'monica-society-data';

@Injectable({ providedIn: 'root' })
export class DataService {
  readonly data = signal<SocietyData>(this.load());

  save(next: SocietyData): void {
    next.residentColors = this.normalizeResidentColors(next.residentColors);
    this.data.set(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  reset(): void {
    this.save(JSON.parse(JSON.stringify(seedData)) as SocietyData);
  }

  importJson(json: string): void {
    const parsed = JSON.parse(json) as SocietyData;
    if (!parsed.societyName || !Array.isArray(parsed.phases) || !Array.isArray(parsed.wings) || !Array.isArray(parsed.flats)) {
      throw new Error('Invalid Monica Classic Apartment backup file.');
    }
    parsed.memberAccounts ??= [];
    parsed.notifications ??= [];
    if (!Array.isArray(parsed.notifications)) {
      throw new Error('Invalid notifications in Monica Classic Apartment backup file.');
    }
    parsed.residentColors = this.normalizeResidentColors(parsed.residentColors);
    this.save(parsed);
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

  private load(): SocietyData {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      if (value) {
        const parsed = JSON.parse(value) as SocietyData;
        parsed.memberAccounts ??= [];
        parsed.notifications ??= [];
        if (!Array.isArray(parsed.notifications)) {
          throw new Error('Invalid notifications in saved society data.');
        }
        parsed.residentColors = this.normalizeResidentColors(parsed.residentColors);
        return parsed;
      }
      return JSON.parse(JSON.stringify(seedData));
    } catch {
      return JSON.parse(JSON.stringify(seedData));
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
