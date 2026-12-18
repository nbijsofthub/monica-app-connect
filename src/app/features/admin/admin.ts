import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { Flat, FlatType, MemberAccount, Vehicle, VehicleType } from '../../core/models/society.models';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="page admin-page">
      <div class="page-heading">
        <div>
          <p class="eyebrow">Admin workspace</p>
          <h1>Manage your society</h1>
          <p class="admin-intro-copy">Set up the building first, then add residents and their sign-in details.</p>
        </div>
      </div>

      @if (message()) { <div class="toast">{{ message() }}</div> }

      <section class="admin-sections">
        <details class="admin-section">
          <summary class="admin-section-summary">
            <span class="section-icon">⌂</span>
            <span class="summary-copy"><strong>Master data</strong><small>Set up phases, wings, floors, and flats</small></span>
            <span class="summary-count">{{ data.data().phases.length }} phases · {{ data.data().wings.length }} wings · {{ data.data().flats.length }} flats</span>
          </summary>
          <div class="admin-grid master-data-content">
        <details class="master-subsection">
          <summary class="master-subsection-summary">
            <span class="step-number">1</span>
            <span class="summary-copy"><strong>Phases</strong><small>Create society sections, such as Phase 1 or Phase 2</small></span>
            <span class="summary-count">{{ data.data().phases.length }} phases</span>
          </summary>
          <div class="master-subsection-content">
          <p class="form-help">Add or rename phases for your society.</p>
          <div class="master-entry-form">
            <label>Phase name<input [(ngModel)]="phaseName" placeholder="e.g. Phase 1"></label>
            <button class="button primary" (click)="addPhase()">Add phase</button>
          </div>
          @for (phase of data.data().phases; track phase.id) {
            <div class="list-row">
              <strong>{{ phase.name }}</strong>
              <div>
                <button class="text-button" (click)="renamePhase(phase.id, phase.name)">Rename</button>
                <button class="danger-button" (click)="deletePhase(phase.id)">Delete</button>
              </div>
            </div>
          }
          </div>
        </details>

        <details class="master-subsection">
          <summary class="master-subsection-summary">
            <span class="step-number">2</span>
            <span class="summary-copy"><strong>Wings</strong><small>Add wings under a phase and set floor counts</small></span>
            <span class="summary-count">{{ data.data().wings.length }} wings</span>
          </summary>
          <div class="master-subsection-content">
          <p class="form-help">Choose the phase first, then add or edit its wings.</p>
          <label class="master-select">Select phase
            <select [(ngModel)]="selectedPhaseId">
              @for (phase of data.data().phases; track phase.id) { <option [value]="phase.id">{{ phase.name }}</option> }
            </select>
          </label>
          <div class="wing-entry-form">
            <label>Wing name<input [(ngModel)]="wingName" placeholder="e.g. Wing A"></label>
            <label>Floors<input [(ngModel)]="floorCount" type="number" min="1" max="20" placeholder="4"></label>
            <button class="button primary" (click)="addWing()">Add wing</button>
          </div>
          @for (wing of selectedWings(); track wing.id) {
            <div class="list-row">
              <div><strong>{{ wing.name }}</strong><small>{{ wing.totalFloors }} floors</small></div>
              <div>
                <button class="text-button" (click)="editWing(wing.id, wing.name, wing.totalFloors)">Edit</button>
                <button class="danger-button" (click)="deleteWing(wing.id)">Delete</button>
              </div>
            </div>
          }
          </div>
        </details>

        <details class="master-subsection wide">
          <summary class="master-subsection-summary">
            <span class="step-number">3</span>
            <span class="summary-copy"><strong>Create flats</strong><small>Generate flats by phase, wing, and floor</small></span>
            <span class="summary-count">{{ data.data().flats.length }} flats</span>
          </summary>
          <div class="master-subsection-content">
          <p class="form-help">Choose a wing, floors, and flat type. Existing flats are left unchanged.</p>
          <div class="generation-form">
            <label>Phase<select [(ngModel)]="generatePhaseId" (ngModelChange)="onGeneratePhaseChange()">
              @for (phase of data.data().phases; track phase.id) { <option [value]="phase.id">{{ phase.name }}</option> }
            </select></label>
            <label>Wing<select [(ngModel)]="generateWingId">
              @for (wing of generateWings(); track wing.id) { <option [value]="wing.id">{{ wing.name }}</option> }
            </select></label>
            <label>Floors<select [(ngModel)]="generateFloorCount" type="number">
              @for (number of floorOptions(); track number) { <option [value]="number">{{ number }}</option> }
            </select></label>
            <label>Units per floor<select [(ngModel)]="unitsPerFloor"><option [value]="1">1</option><option [value]="2">2</option></select></label>
            <label>Flat type<select [(ngModel)]="generateFlatType"><option value="1 BHK">1 BHK</option><option value="2 BHK">2 BHK</option></select></label>
            <button class="button primary" (click)="generateFlats()">Generate</button>
          </div>
          </div>
        </details>

        <article class="panel wide utilities">
          <h2>Data backup</h2>
          <button class="button" (click)="exportData()">Export JSON backup</button>
          <label class="button file-button">Import JSON backup<input type="file" accept=".json,application/json" (change)="importData($event)"></label>
          <button class="button danger" (click)="resetData()">Reset demo data</button>
        </article>
          </div>
        </details>

        <details class="admin-section">
          <summary class="admin-section-summary">
            <span class="section-icon resident-icon">♙</span>
            <span class="summary-copy"><strong>Residents & accounts</strong><small>Add or edit owner and tenant information and sign-in access</small></span>
            <span class="summary-count">{{ data.data().memberAccounts.length }} accounts</span>
          </summary>
          <div class="admin-grid">
        <article class="panel wide">
          <div class="panel-heading">
            <div>
              <p class="eyebrow">Flat information</p>
              <h2>Vehicle assignments</h2>
            </div>
          </div>
          <label>Select flat
            <select [(ngModel)]="selectedFlatId" (ngModelChange)="loadFlat()">
              <option value="">Choose a flat</option>
              @for (flat of data.data().flats; track flat.id) { <option [value]="flat.id">{{ flat.flatNo }} - {{ flat.ownerName }}</option> }
            </select>
          </label>
          @if (editingFlat()) {
            <div class="vehicle-assignment">
              <div class="selected-flat-summary">
                <strong>{{ editingFlat()!.flatNo }} <span>{{ editingFlat()!.flatType }}</span></strong>
                <span>Current resident: {{ data.getResident(editingFlat()!) || 'Not assigned' }}</span>
              </div>
              <div class="vehicle-editor">
                <h3>Registered vehicles</h3>
                @for (vehicle of editingFlat()!.vehicles; track vehicle.id) {
                  <div class="admin-vehicle-row">
                    <div class="admin-vehicle-fields">
                      <label>Type<select [(ngModel)]="vehicle.type"><option value="2W">2W</option><option value="4W">4W</option></select></label>
                      <label>Vehicle name<input [(ngModel)]="vehicle.name" placeholder="e.g. Honda Activa"></label>
                      <label>Vehicle number<input [(ngModel)]="vehicle.vehicleNumber" (ngModelChange)="vehicle.vehicleNumber = normalize(vehicle.vehicleNumber)"></label>
                    </div>
                    <div class="admin-vehicle-photo">
                      @if (vehicle.photoDataUrl) {
                        <img [src]="vehicle.photoDataUrl" [alt]="(vehicle.name || vehicle.type + ' vehicle') + ' photo'">
                        <button class="text-button" (click)="clearVehiclePhoto(vehicle)">Remove photo</button>
                      }
                      <label class="photo-upload-button">{{ vehicle.photoDataUrl ? 'Change photo' : 'Add photo' }}
                        <input type="file" accept="image/*" (change)="handleVehiclePhoto($event, vehicle)">
                      </label>
                      <button class="danger-button" (click)="removeVehicle(vehicle.id)">Remove vehicle</button>
                    </div>
                  </div>
                }
                <div class="new-vehicle-form">
                  <label>Type<select [(ngModel)]="newVehicleType"><option value="2W">2W</option><option value="4W">4W</option></select></label>
                  <label>Vehicle name<input [(ngModel)]="newVehicleName" placeholder="e.g. Honda Activa"></label>
                  <label>Vehicle number<input [(ngModel)]="newVehicleNumber" placeholder="MH12AB1234"></label>
                  <label class="photo-upload-button">Add optional photo
                    <input type="file" accept="image/*" (change)="handleVehiclePhoto($event)">
                  </label>
                  @if (newVehiclePhotoDataUrl) {
                    <div class="new-photo-preview">
                      <img [src]="newVehiclePhotoDataUrl" alt="New vehicle preview">
                      <button class="text-button" (click)="newVehiclePhotoDataUrl = ''">Remove photo</button>
                    </div>
                  }
                  <button class="button" (click)="addVehicle()">Add vehicle</button>
                </div>
              </div>
              <button class="button primary" (click)="saveFlat()">Save vehicle details</button>
            </div>
          }
        </article>

        <article class="panel wide accounts-panel">
          <div class="panel-heading">
            <div>
              <p class="eyebrow">Member access</p>
              <h2>Owner & tenant credentials</h2>
            </div>
            <span class="count-badge">{{ data.data().memberAccounts.length }} accounts</span>
          </div>
          <p class="form-help">Choose the flat and resident type. Saving keeps their directory details and account access in sync.</p>

          <div class="account-form">
            <label>Flat
              <select [(ngModel)]="accountFlatId" (ngModelChange)="loadAccountFlat()">
                <option value="">Select flat</option>
                @for (flat of data.data().flats; track flat.id) {
                  <option [value]="flat.id">{{ flat.flatNo }} - {{ flat.ownerName || 'No owner assigned' }}</option>
                }
              </select>
            </label>
            <label>Resident type
              <select [(ngModel)]="accountResidentType" (ngModelChange)="loadAccountFlat()">
                <option value="Owner">Owner</option>
                <option value="Tenant">Tenant</option>
              </select>
            </label>
            <label>Resident name<input [(ngModel)]="accountName" placeholder="Full name"></label>
            <label>Phone number<input [(ngModel)]="accountPhone" inputmode="tel" placeholder="+91 98765 43210"></label>
            <label>Username<input [(ngModel)]="accountUsername" autocomplete="off" placeholder="e.g. amit.patil"></label>
            <label>Password<input [(ngModel)]="accountPassword" type="password" autocomplete="new-password" placeholder="Minimum 6 characters"></label>
          </div>

          <button class="button primary" (click)="saveAccount()">{{ editingAccountId ? 'Save resident & account' : 'Add resident & create account' }}</button>
          @if (editingAccountId) { <button class="button" (click)="resetAccountForm()">Cancel</button> }

          <div class="accounts-list">
            @for (account of data.data().memberAccounts; track account.id) {
              <div class="account-row" [class.inactive]="!account.active">
                <div class="account-avatar">{{ initials(account.residentName) }}</div>
                <div class="account-details">
                  <strong>{{ account.residentName }}</strong>
                  <span>{{ account.residentType }} · {{ flatLabel(account.flatId) }}</span>
                  <small>@{{ account.username }} · {{ account.phone }}</small>
                </div>
                <div class="account-actions">
                  <button class="text-button" (click)="editAccount(account)">{{ account.active ? 'Edit' : 'Reactivate' }}</button>
                  <button class="danger-button" (click)="toggleAccount(account.id)">{{ account.active ? 'Disable' : 'Enable' }}</button>
                </div>
              </div>
            }
            @if (!data.data().memberAccounts.length) {
              <div class="empty-state compact">No resident accounts created yet.</div>
            }
          </div>
        </article>
          </div>
        </details>

        <details class="admin-section">
          <summary class="admin-section-summary">
            <span class="section-icon appearance-icon">◒</span>
            <span class="summary-copy"><strong>Directory color coding</strong><small>Choose the colors used to identify owners and tenants</small></span>
          </summary>
          <div class="admin-grid">
            <article class="panel wide color-settings-panel">
              <div class="entry-heading">
                <div><h2>Resident role colors</h2></div>
                <p>Labels remain visible alongside color for clarity and accessibility.</p>
              </div>
              <div class="resident-color-fields">
                <label class="resident-color-field">
                  <span><strong>Owner</strong><small>Used for owner-occupied flats and owner contacts</small></span>
                  <span class="color-picker-control"><input type="color" [(ngModel)]="ownerColor"><code>{{ ownerColor }}</code></span>
                </label>
                <label class="resident-color-field">
                  <span><strong>Tenant</strong><small>Used for tenant-occupied flats and tenant contacts</small></span>
                  <span class="color-picker-control"><input type="color" [(ngModel)]="tenantColor"><code>{{ tenantColor }}</code></span>
                </label>
              </div>
              <div class="color-preview">
                <span class="directory-status" [style.--resident-color]="ownerColor">Owner</span>
                <span class="directory-status tenant" [style.--resident-color]="tenantColor">Tenant</span>
                <small>Preview</small>
              </div>
              <button class="button primary" (click)="saveResidentColors()">Save color settings</button>
            </article>
          </div>
        </details>
      </section>
    </main>
  `,
})
export class AdminComponent {
  data = inject(DataService);
  message = signal('');
  phaseName = '';
  selectedPhaseId = this.data.data().phases[0]?.id ?? '';
  wingName = '';
  floorCount = 4;
  generatePhaseId = this.selectedPhaseId;
  generateWingId = this.data.data().wings.find((wing) => wing.phaseId === this.generatePhaseId)?.id ?? '';
  generateFloorCount = 4;
  unitsPerFloor = 2;
  generateFlatType: FlatType = '1 BHK';
  selectedFlatId = '';
  editingFlat = signal<Flat | null>(null);
  newVehicleType: VehicleType = '4W';
  newVehicleName = '';
  newVehicleNumber = '';
  newVehiclePhotoDataUrl = '';
  accountFlatId = '';
  accountResidentType: 'Owner' | 'Tenant' = 'Owner';
  accountName = '';
  accountPhone = '';
  accountUsername = '';
  accountPassword = '';
  editingAccountId = '';
  ownerColor = this.data.data().residentColors.owner;
  tenantColor = this.data.data().residentColors.tenant;

  notify(text: string): void {
    this.message.set(text);
    window.setTimeout(() => this.message.set(''), 2500);
  }

  addPhase(): void {
    const name = this.phaseName.trim();
    if (!name) return;
    const next = structuredClone(this.data.data());
    next.phases.push({ id: `phase-${Date.now()}`, name });
    this.data.save(next);
    this.phaseName = '';
    this.notify('Phase added.');
  }

  renamePhase(id: string, current: string): void {
    const name = window.prompt('Phase name', current)?.trim();
    if (!name) return;
    const next = structuredClone(this.data.data());
    const phase = next.phases.find((item) => item.id === id);
    if (phase) phase.name = name;
    this.data.save(next);
    this.notify('Phase renamed.');
  }

  deletePhase(id: string): void {
    if (!window.confirm('Delete this phase and all its wings and flats?')) return;
    const next = structuredClone(this.data.data());
    const wingIds = new Set(next.wings.filter((wing) => wing.phaseId === id).map((wing) => wing.id));
    next.phases = next.phases.filter((phase) => phase.id !== id);
    next.wings = next.wings.filter((wing) => wing.phaseId !== id);
    next.flats = next.flats.filter((flat) => !wingIds.has(flat.wingId) && flat.phaseId !== id);
    this.data.save(next);
    this.notify('Phase deleted.');
  }

  selectedWings() {
    return this.data.data().wings.filter((wing) => wing.phaseId === this.selectedPhaseId);
  }

  addWing(): void {
    const name = this.wingName.trim();
    if (!name || !this.selectedPhaseId) return;
    const next = structuredClone(this.data.data());
    next.wings.push({
      id: `wing-${Date.now()}`,
      phaseId: this.selectedPhaseId,
      name,
      totalFloors: Math.max(1, Number(this.floorCount)),
    });
    this.data.save(next);
    this.wingName = '';
    this.notify('Wing added.');
  }

  editWing(id: string, currentName: string, currentFloors: number): void {
    const name = window.prompt('Wing name', currentName)?.trim();
    const floors = window.prompt('Number of floors', String(currentFloors));
    if (!name || !floors) return;
    const next = structuredClone(this.data.data());
    const wing = next.wings.find((item) => item.id === id);
    if (wing) {
      wing.name = name;
      wing.totalFloors = Math.max(1, Number(floors));
    }
    this.data.save(next);
    this.notify('Wing updated.');
  }

  deleteWing(id: string): void {
    if (!window.confirm('Delete this wing and all its flats?')) return;
    const next = structuredClone(this.data.data());
    next.wings = next.wings.filter((wing) => wing.id !== id);
    next.flats = next.flats.filter((flat) => flat.wingId !== id);
    this.data.save(next);
    this.notify('Wing deleted.');
  }

  generateWings() {
    return this.data.data().wings.filter((wing) => wing.phaseId === this.generatePhaseId);
  }

  onGeneratePhaseChange(): void {
    this.generateWingId = this.generateWings()[0]?.id ?? '';
    const wing = this.data.data().wings.find((item) => item.id === this.generateWingId);
    if (wing && this.generateFloorCount > wing.totalFloors) {
      this.generateFloorCount = wing.totalFloors;
    }
  }

  floorOptions(): number[] {
    const wing = this.data.data().wings.find((item) => item.id === this.generateWingId);
    const count = wing?.totalFloors ?? 5;
    return Array.from({ length: count }, (_, index) => index + 1);
  }

  generateFlats(): void {
    if (!this.generatePhaseId || !this.generateWingId) return;
    const next = structuredClone(this.data.data());
    const wing = next.wings.find((item) => item.id === this.generateWingId);
    if (!wing) return;
    for (let floor = 1; floor <= Number(this.generateFloorCount); floor++) {
      for (let unit = 1; unit <= Number(this.unitsPerFloor); unit++) {
        const flatNo = `${wing.name.replace('Wing ', '')}-${floor}0${unit}`;
        if (next.flats.some((flat) => flat.phaseId === this.generatePhaseId && flat.wingId === this.generateWingId && flat.flatNo === flatNo)) continue;
        next.flats.push({
          id: `flat-${Date.now()}-${floor}-${unit}`,
          phaseId: this.generatePhaseId,
          wingId: this.generateWingId,
          floorNumber: floor,
          flatNo,
          flatType: this.generateFlatType,
          ownerName: '',
          ownerPhone: '',
          isOwnerLiving: true,
          tenantName: '',
          tenantPhone: '',
          vehicles: [],
        });
      }
    }
    this.data.save(next);
    this.notify('Flats generated.');
  }

  loadFlat(): void {
    const flat = this.data.data().flats.find((item) => item.id === this.selectedFlatId);
    this.editingFlat.set(flat ? structuredClone(flat) : null);
  }

  normalize(value: string): string {
    return this.data.normalizeVehicleNumber(value);
  }

  addVehicle(): void {
    const flat = this.editingFlat();
    if (!flat) return;
    const number = this.normalize(this.newVehicleNumber);
    if (!this.newVehicleName.trim() || !number) {
      this.notify('Enter the vehicle name and registration number.');
      return;
    }
    if (this.data.data().flats.some((item) => item.vehicles.some((vehicle) =>
      this.normalize(vehicle.vehicleNumber) === number && item.id !== flat.id)) ||
      flat.vehicles.some((vehicle) => this.normalize(vehicle.vehicleNumber) === number)) {
      this.notify('Vehicle number already exists.');
      return;
    }
    flat.vehicles.push({
      id: `vehicle-${Date.now()}`,
      type: this.newVehicleType,
      vehicleNumber: number,
      name: this.newVehicleName.trim(),
      ...(this.newVehiclePhotoDataUrl ? { photoDataUrl: this.newVehiclePhotoDataUrl } : {}),
    });
    this.newVehicleName = '';
    this.newVehicleNumber = '';
    this.newVehiclePhotoDataUrl = '';
  }

  handleVehiclePhoto(event: Event, vehicle?: Vehicle): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    if (!file.type.startsWith('image/')) {
      this.notify('Choose an image file for the vehicle photo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.notify('Vehicle photos must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => this.notify('Could not read the selected vehicle photo.');
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.notify('Could not read the selected vehicle photo.');
        return;
      }

      const image = new Image();
      image.onerror = () => this.notify('The selected file is not a readable image.');
      image.onload = () => {
        try {
          const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext('2d');
          if (!context) {
            this.notify('Could not process the selected vehicle photo.');
            return;
          }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const photo = canvas.toDataURL('image/jpeg', 0.75);
          if (vehicle) vehicle.photoDataUrl = photo;
          else this.newVehiclePhotoDataUrl = photo;
        } catch {
          this.notify('Could not process the selected vehicle photo.');
        }
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  clearVehiclePhoto(vehicle: Vehicle): void {
    delete vehicle.photoDataUrl;
  }

  removeVehicle(id: string): void {
    const flat = this.editingFlat();
    if (flat) flat.vehicles = flat.vehicles.filter((vehicle) => vehicle.id !== id);
  }

  saveFlat(): void {
    const flat = this.editingFlat();
    if (!flat) return;
    const next = structuredClone(this.data.data());
    const index = next.flats.findIndex((item) => item.id === flat.id);
    if (index >= 0) next.flats[index] = flat;
    this.data.save(next);
    this.notify('Member details saved.');
  }

  flatLabel(flatId: string): string {
    return this.data.data().flats.find((flat) => flat.id === flatId)?.flatNo ?? 'Flat unavailable';
  }

  initials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'M';
  }

  saveAccount(): void {
    if (!this.accountFlatId || !this.accountName.trim() || !this.accountPhone.trim() ||
      !this.accountUsername.trim() || !this.accountPassword.trim()) {
      this.notify('Complete every resident account field.');
      return;
    }
    if (this.accountPassword.trim().length < 6) {
      this.notify('Password must contain at least 6 characters.');
      return;
    }

    const username = this.accountUsername.trim().toLowerCase();
    const next = structuredClone(this.data.data());
    next.memberAccounts ??= [];
    const duplicate = next.memberAccounts.find((account) =>
      account.id !== this.editingAccountId && account.username.toLowerCase() === username,
    );
    if (duplicate) {
      this.notify('This username is already in use.');
      return;
    }

    const duplicateResident = next.memberAccounts.find((account) =>
      account.id !== this.editingAccountId &&
      account.flatId === this.accountFlatId &&
      account.residentType === this.accountResidentType,
    );
    if (duplicateResident) {
      this.notify(`An account already exists for this ${this.accountResidentType.toLowerCase()} in the selected flat.`);
      return;
    }

    const flat = next.flats.find((item) => item.id === this.accountFlatId);
    if (!flat) {
      this.notify('Select a valid flat for this resident.');
      return;
    }
    if (this.accountResidentType === 'Owner') {
      flat.ownerName = this.accountName.trim();
      flat.ownerPhone = this.accountPhone.trim();
      flat.isOwnerLiving = !flat.tenantName.trim() || !flat.tenantPhone.trim();
    } else {
      flat.tenantName = this.accountName.trim();
      flat.tenantPhone = this.accountPhone.trim();
      flat.isOwnerLiving = false;
    }

    const isEditing = Boolean(this.editingAccountId);
    if (isEditing) {
      const account = next.memberAccounts.find((item) => item.id === this.editingAccountId);
      if (account) Object.assign(account, {
        flatId: this.accountFlatId,
        residentType: this.accountResidentType,
        residentName: this.accountName.trim(),
        phone: this.accountPhone.trim(),
        username,
        password: this.accountPassword,
        active: true,
      });
    } else {
      next.memberAccounts.push({
        id: `member-${Date.now()}`,
        flatId: this.accountFlatId,
        residentType: this.accountResidentType,
        residentName: this.accountName.trim(),
        phone: this.accountPhone.trim(),
        username,
        password: this.accountPassword,
        active: true,
      });
      const createdAt = new Date().toISOString();
      next.notifications ??= [];
      next.notifications.push(
        {
          id: `notification-admin-${Date.now()}`,
          targetUsername: 'admin',
          title: 'Resident account created',
          message: `${this.accountName.trim()} was added to ${flat.flatNo}.`,
          createdAt,
          read: false,
        },
        {
          id: `notification-member-${Date.now()}`,
          targetUsername: username,
          title: 'Welcome to Monica Classic Apartment',
          message: `Your resident account for ${flat.flatNo} is ready.`,
          createdAt,
          read: false,
        },
      );
    }

    this.data.save(next);
    this.resetAccountForm();
    this.notify(isEditing ? 'Member account updated.' : 'Member account created.');
  }

  editAccount(account: MemberAccount): void {
    this.editingAccountId = account.id;
    this.accountFlatId = account.flatId;
    this.accountResidentType = account.residentType;
    this.accountName = account.residentName;
    this.accountPhone = account.phone;
    this.accountUsername = account.username;
    this.accountPassword = account.password;
  }

  loadAccountFlat(): void {
    const flat = this.data.data().flats.find((item) => item.id === this.accountFlatId);
    if (!flat) {
      this.resetAccountCredentials();
      return;
    }
    const account = this.data.data().memberAccounts.find((item) =>
      item.flatId === flat.id && item.residentType === this.accountResidentType,
    );
    if (account) {
      this.editAccount(account);
      return;
    }

    this.editingAccountId = '';
    this.accountName = this.accountResidentType === 'Owner' ? flat.ownerName : flat.tenantName;
    this.accountPhone = this.accountResidentType === 'Owner' ? flat.ownerPhone : flat.tenantPhone;
    this.accountUsername = '';
    this.accountPassword = '';
  }

  toggleAccount(id: string): void {
    const next = structuredClone(this.data.data());
    const account = next.memberAccounts.find((item) => item.id === id);
    if (!account) return;
    account.active = !account.active;
    this.data.save(next);
    this.notify(account.active ? 'Member account enabled.' : 'Member account disabled.');
  }

  resetAccountForm(): void {
    this.editingAccountId = '';
    this.accountFlatId = '';
    this.accountResidentType = 'Owner';
    this.accountName = '';
    this.accountPhone = '';
    this.accountUsername = '';
    this.accountPassword = '';
  }

  private resetAccountCredentials(): void {
    this.editingAccountId = '';
    this.accountName = '';
    this.accountPhone = '';
    this.accountUsername = '';
    this.accountPassword = '';
  }

  exportData(): void {
    const blob = new Blob([this.data.exportJson()], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'monica-classic-apartment-backup.json';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  importData(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    file.text().then((text) => {
      try {
        this.data.importJson(text);
        this.ownerColor = this.data.data().residentColors.owner;
        this.tenantColor = this.data.data().residentColors.tenant;
        this.notify('Backup imported.');
      } catch (error) {
        this.notify(error instanceof Error ? error.message : 'Import failed.');
      }
    });
  }

  resetData(): void {
    if (!window.confirm('Reset all society data to the demo seed data?')) return;
    this.data.reset();
    this.ownerColor = this.data.data().residentColors.owner;
    this.tenantColor = this.data.data().residentColors.tenant;
    this.editingFlat.set(null);
    this.selectedFlatId = '';
    this.notify('Demo data restored.');
  }

  saveResidentColors(): void {
    const next = structuredClone(this.data.data());
    next.residentColors = { owner: this.ownerColor, tenant: this.tenantColor };
    this.data.save(next);
    this.notify('Directory colors saved.');
  }
}
