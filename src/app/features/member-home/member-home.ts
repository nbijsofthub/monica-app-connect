import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { DataService } from '../../core/services/data.service';
import { Vehicle } from '../../core/models/society.models';
import { MobilePickerComponent, MobilePickerOption, MobilePickerValue } from '../../shared/mobile-picker/mobile-picker';

@Component({
  standalone: true,
  imports: [FormsModule, MobilePickerComponent],
  template: `
    <main class="page member-home-page">
      <section class="hero member-home-hero">
        <div>
          <p class="eyebrow">Resident account</p>
          <h1>My home</h1>
          <p>Your details and vehicles.</p>
        </div>
        @if (flat(); as memberFlat) {
          <div class="member-home-flat-badge">
            <span>YOUR FLAT</span>
            <strong>{{ memberFlat.flatNo }}</strong>
          </div>
        }
      </section>

      @if (flat(); as memberFlat) {
        <section class="member-home-grid">
          <article class="panel member-account-card">
            <div class="panel-heading">
              <div><p class="eyebrow">Your information</p><h2>Resident details</h2></div>
              @if (!editingProfile()) {
                <button class="button member-edit-details-button" type="button" (click)="startEditingProfile()">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="m14 5 5 5M4 20l4.2-.8L19 8.4 15.6 5 4.8 15.8 4 20Z" />
                  </svg>
                  Edit details
                </button>
              }
            </div>

            @if (editingProfile()) {
              <form class="member-account-form" (ngSubmit)="saveProfile()">
                <label>Full name
                  <input [(ngModel)]="profileName" name="profileName" autocomplete="name" maxlength="120" required>
                </label>
                <label>Phone number
                  <input [(ngModel)]="profilePhone" name="profilePhone" autocomplete="tel" inputmode="tel" maxlength="40">
                </label>
                <label>Username
                  <input [value]="auth.user()?.username ?? ''" readonly>
                </label>
                @if (profileError()) { <p class="error" role="alert">{{ profileError() }}</p> }
                @if (profileSuccess()) { <p class="success-message" role="status">{{ profileSuccess() }}</p> }
                <div class="member-home-actions">
                  <button class="button" type="button" (click)="cancelEditingProfile()">Cancel</button>
                  <button class="button primary" type="submit" [disabled]="savingProfile()">
                    {{ savingProfile() ? 'Saving details…' : 'Save my details' }}
                  </button>
                </div>
              </form>
            } @else {
              <dl class="member-account-details">
                <div><dt>Name</dt><dd>{{ auth.user()?.displayName || auth.user()?.residentName || 'Not set' }}</dd></div>
                <div><dt>Resident type</dt><dd>{{ memberType() }}</dd></div>
                <div><dt>Phone</dt><dd>{{ auth.user()?.phone || 'Not set' }}</dd></div>
                <div><dt>Username</dt><dd>{{ auth.user()?.username }}</dd></div>
                <div><dt>Phase</dt><dd>{{ phaseName() }}</dd></div>
                <div><dt>Wing · Floor</dt><dd>{{ wingName() }} · {{ memberFlat.floorNumber }}</dd></div>
                <div><dt>Flat type</dt><dd>{{ memberFlat.flatType }}</dd></div>
              </dl>
              @if (profileSuccess()) { <p class="success-message" role="status">{{ profileSuccess() }}</p> }
            }
          </article>

          <section class="panel member-vehicle-manager">
            <div class="panel-heading">
              <div><p class="eyebrow">Your flat</p><h2>Vehicles</h2></div>
              <div class="member-vehicle-heading-actions">
                <span class="count-badge">{{ vehicleDrafts().length }}</span>
                <button class="button member-add-vehicle-button" type="button" (click)="addVehicle()" [disabled]="savingVehicles()">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
                  Add new
                </button>
              </div>
            </div>
            <p class="form-help">Manage vehicles registered to {{ memberFlat.flatNo }}.</p>
            @if (vehicleError()) { <p class="error" role="alert">{{ vehicleError() }}</p> }
            @if (vehicleSuccess()) { <p class="success-message" role="status">{{ vehicleSuccess() }}</p> }

            <div class="member-vehicle-list">
              @for (vehicle of vehicleDrafts(); track vehicle.id) {
                <article class="member-vehicle-card">
                  <div class="member-vehicle-card-heading">
                    <div class="member-vehicle-summary">
                      <span class="member-vehicle-type-badge">{{ vehicle.type }}</span>
                      <div>
                        <strong>{{ vehicle.name?.trim() || 'New vehicle' }}</strong>
                        <span>{{ vehicle.vehicleNumber || 'Registration not set' }}</span>
                      </div>
                    </div>
                    <button
                      class="member-vehicle-toggle"
                      type="button"
                      [attr.aria-expanded]="isVehicleExpanded(vehicle.id)"
                      [attr.aria-controls]="'member-vehicle-fields-' + vehicle.id"
                      (click)="toggleVehicleExpanded(vehicle.id)">
                      {{ isVehicleExpanded(vehicle.id) ? 'Hide details' : 'Edit details' }}
                      <svg [class.expanded]="isVehicleExpanded(vehicle.id)" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  </div>
                  @if (isVehicleExpanded(vehicle.id)) {
                    <div class="member-vehicle-row" [id]="'member-vehicle-fields-' + vehicle.id">
                      <div class="member-vehicle-controls">
                        <div class="picker-field">
                          <span>Vehicle type</span>
                          <app-mobile-picker
                            ariaLabel="Vehicle type"
                            [options]="vehicleTypeOptions"
                            [value]="vehicle.type"
                            (valueChange)="setVehicleType(vehicle.id, $event)" />
                        </div>
                        <button
                          class="danger-button member-vehicle-remove"
                          type="button"
                          aria-label="Delete vehicle"
                          title="Delete this vehicle"
                          (click)="removeVehicle(vehicle.id)">Delete</button>
                      </div>
                      <label>Vehicle name
                        <input
                          [ngModel]="vehicle.name ?? ''"
                          (ngModelChange)="updateVehicle(vehicle.id, { name: $event })"
                          placeholder="e.g. Honda Activa">
                      </label>
                      <label>Registration number
                        <input
                          [ngModel]="vehicle.vehicleNumber"
                          (ngModelChange)="updateVehicle(vehicle.id, { vehicleNumber: $event })"
                          placeholder="e.g. MH12AB1234"
                          autocapitalize="characters">
                      </label>
                      <button
                        class="button primary member-vehicle-save-button"
                        type="button"
                        (click)="saveVehicles()"
                        [disabled]="savingVehicles()">
                        {{ savingVehicles() ? 'Saving…' : 'Save vehicle' }}
                      </button>
                    </div>
                  }
                </article>
              } @empty {
                <p class="muted">No vehicles are registered to your flat yet.</p>
              }
            </div>

            @if (hasPendingVehicleDeletes()) {
              <div class="member-vehicle-actions">
                <span class="member-vehicle-actions-label">Save to confirm deleted vehicles.</span>
                <button class="button primary member-save-vehicles-button" type="button" (click)="saveVehicles()" [disabled]="savingVehicles()">
                  {{ savingVehicles() ? 'Saving…' : 'Save changes' }}
                </button>
              </div>
            }
          </section>
        </section>
      } @else {
        <div class="empty-state">
          <strong>Your flat details are unavailable</strong>
          <p>Please contact your society administrator.</p>
        </div>
      }
    </main>
  `,
})
export class MemberHomeComponent {
  readonly auth = inject(AuthService);
  private readonly data = inject(DataService);
  readonly flat = computed(() => {
    const flatId = this.auth.user()?.flatId;
    return flatId ? this.data.visibleFlats().find((item) => item.id === flatId) ?? null : null;
  });
  readonly vehicleTypeOptions: MobilePickerOption[] = [
    { value: '2W', label: '2W' },
    { value: '4W', label: '4W' },
  ];
  readonly vehicleDrafts = signal<Vehicle[]>([]);
  readonly savedVehicles = signal<Vehicle[]>([]);
  readonly expandedVehicleIds = signal<string[]>([]);
  readonly editingProfile = signal(false);
  readonly savingProfile = signal(false);
  readonly savingVehicles = signal(false);
  readonly profileError = signal('');
  readonly profileSuccess = signal('');
  readonly vehicleError = signal('');
  readonly vehicleSuccess = signal('');
  profileName = '';
  profilePhone = '';

  constructor() {
    const vehicles = structuredClone(this.flat()?.vehicles ?? []);
    this.vehicleDrafts.set(vehicles);
    this.savedVehicles.set(structuredClone(vehicles));
  }

  memberType(): string {
    const username = this.auth.user()?.username.toLowerCase();
    return this.data.data().memberAccounts.find((account) =>
      account.username.toLowerCase() === username,
    )?.residentType ?? 'Resident';
  }

  phaseName(): string {
    const phaseId = this.flat()?.phaseId;
    return this.data.data().phases.find((phase) => phase.id === phaseId)?.name ?? '';
  }

  wingName(): string {
    const wingId = this.flat()?.wingId;
    return this.data.data().wings.find((wing) => wing.id === wingId)?.name ?? '';
  }

  startEditingProfile(): void {
    const user = this.auth.user();
    this.profileName = user?.displayName || user?.residentName || '';
    this.profilePhone = user?.phone ?? '';
    this.profileError.set('');
    this.profileSuccess.set('');
    this.editingProfile.set(true);
  }

  cancelEditingProfile(): void {
    this.editingProfile.set(false);
    this.profileError.set('');
  }

  async saveProfile(): Promise<void> {
    this.profileError.set('');
    this.profileSuccess.set('');
    if (!this.profileName.trim()) {
      this.profileError.set('Enter your name.');
      return;
    }

    this.savingProfile.set(true);
    try {
      await this.auth.updateProfile(this.profileName, this.profilePhone);
      await this.data.load();
      this.editingProfile.set(false);
      this.profileSuccess.set('Your details have been updated.');
    } catch (error) {
      this.profileError.set(this.errorMessage(error, 'Unable to save your details.'));
    } finally {
      this.savingProfile.set(false);
    }
  }

  addVehicle(): void {
    this.vehicleError.set('');
    this.vehicleSuccess.set('');
    const vehicle: Vehicle = {
      id: `vehicle-${crypto.randomUUID()}`,
      type: '2W',
      vehicleNumber: '',
      name: '',
    };
    this.vehicleDrafts.update((vehicles) => [...vehicles, vehicle]);
    this.expandedVehicleIds.update((ids) => [...ids, vehicle.id]);
  }

  isVehicleExpanded(id: string): boolean {
    return this.expandedVehicleIds().includes(id);
  }

  hasPendingVehicleDeletes(): boolean {
    const draftIds = new Set(this.vehicleDrafts().map((vehicle) => vehicle.id));
    return this.savedVehicles().some((vehicle) => !draftIds.has(vehicle.id));
  }

  toggleVehicleExpanded(id: string): void {
    this.expandedVehicleIds.update((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
    );
  }

  setVehicleType(id: string, value: MobilePickerValue): void {
    if (value === '2W' || value === '4W') this.updateVehicle(id, { type: value });
  }

  updateVehicle(id: string, changes: Partial<Vehicle>): void {
    this.vehicleError.set('');
    this.vehicleSuccess.set('');
    this.vehicleDrafts.update((vehicles) =>
      vehicles.map((vehicle) => vehicle.id === id ? { ...vehicle, ...changes } : vehicle),
    );
  }

  removeVehicle(id: string): void {
    this.vehicleError.set('');
    this.vehicleSuccess.set('');
    this.vehicleDrafts.update((vehicles) => vehicles.filter((vehicle) => vehicle.id !== id));
    this.expandedVehicleIds.update((ids) => ids.filter((item) => item !== id));
  }

  async saveVehicles(): Promise<void> {
    this.vehicleError.set('');
    this.vehicleSuccess.set('');
    if (!this.flat()) {
      this.vehicleError.set('Your flat could not be found. Contact the society administrator.');
      return;
    }

    const vehicles = this.vehicleDrafts().map((vehicle) => ({
      ...vehicle,
      name: vehicle.name?.trim() ?? '',
      vehicleNumber: this.data.normalizeVehicleNumber(vehicle.vehicleNumber),
    }));
    if (vehicles.some((vehicle) => !vehicle.vehicleNumber)) {
      this.vehicleError.set('Enter a registration number for each vehicle.');
      return;
    }
    if (new Set(vehicles.map((vehicle) => vehicle.vehicleNumber)).size !== vehicles.length) {
      this.vehicleError.set('Each vehicle must have a unique registration number.');
      return;
    }

    this.savingVehicles.set(true);
    try {
      await this.data.updateMyVehicles(vehicles);
      const saved = structuredClone(this.flat()?.vehicles ?? []);
      this.vehicleDrafts.set(saved);
      this.savedVehicles.set(structuredClone(saved));
      this.vehicleSuccess.set('Vehicle details saved.');
    } catch (error) {
      this.vehicleError.set(this.errorMessage(error, 'Unable to save vehicle details.'));
    } finally {
      this.savingVehicles.set(false);
    }
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) return 'Could not reach the society server. Check your connection and try again.';
      if (error.status === 404) return 'The member update service is unavailable. Restart the society API and try again.';
      if (typeof error.error?.message === 'string') return error.error.message;
      if (error.error?.errors) {
        return Object.values(error.error.errors as Record<string, string[]>).flat().join(' ');
      }
    }
    return error instanceof Error ? error.message : fallback;
  }
}
