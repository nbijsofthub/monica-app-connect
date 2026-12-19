import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { Flat, FlatType, MemberAccount, SocietyData, Vehicle, VehicleType } from '../../core/models/society.models';
import { AuthService } from '../../core/services/auth.service';
import { MobilePickerComponent, MobilePickerOption, MobilePickerValue } from '../../shared/mobile-picker/mobile-picker';

@Component({
  standalone: true,
  imports: [FormsModule, MobilePickerComponent],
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
          <div class="master-select picker-field">
            <span>Select phase</span>
            <app-mobile-picker
              ariaLabel="Select phase"
              [options]="phasePickerOptions()"
              [value]="selectedPhaseId"
              (valueChange)="selectWingPhase($event)" />
          </div>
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
            <div class="picker-field">
              <span>Phase</span>
              <app-mobile-picker
                ariaLabel="Phase"
                [options]="phasePickerOptions()"
                [value]="generatePhaseId"
                (valueChange)="selectGeneratePhase($event)" />
            </div>
            <div class="picker-field">
              <span>Wing</span>
              <app-mobile-picker
                ariaLabel="Wing"
                [options]="generateWingPickerOptions()"
                [value]="generateWingId"
                (valueChange)="selectGenerateWing($event)" />
            </div>
            <div class="picker-field">
              <span>Floors</span>
              <app-mobile-picker
                ariaLabel="Floors"
                [options]="floorPickerOptions()"
                [value]="generateFloorCount"
                (valueChange)="selectGenerateFloorCount($event)" />
            </div>
            <div class="picker-field">
              <span>Units per floor</span>
              <app-mobile-picker
                ariaLabel="Units per floor"
                [options]="unitPickerOptions()"
                [value]="unitsPerFloor"
                (valueChange)="selectUnitsPerFloor($event)" />
            </div>
            <div class="picker-field">
              <span>Flat type</span>
              <app-mobile-picker
                ariaLabel="Flat type"
                [options]="flatTypePickerOptions()"
                [value]="generateFlatType"
                (valueChange)="selectGenerateFlatType($event)" />
            </div>
            <button class="button primary" (click)="generateFlats()">Generate</button>
          </div>
          </div>
        </details>

        <article class="panel wide utilities">
          <h2>Data backup</h2>
          <button class="button" (click)="exportData()">Export JSON backup</button>
          <label class="button file-button">Import JSON backup<input type="file" accept=".json,application/json" (change)="importData($event)"></label>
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
          <div class="picker-field">
            <span>Select flat</span>
            <app-mobile-picker
              ariaLabel="Select flat"
              [options]="vehicleFlatPickerOptions()"
              [value]="selectedFlatId"
              (valueChange)="selectVehicleFlat($event)" />
          </div>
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
                      <div class="picker-field">
                        <span>Type</span>
                        <app-mobile-picker
                          ariaLabel="Vehicle type"
                          [options]="vehicleTypePickerOptions()"
                          [value]="vehicle.type"
                          (valueChange)="setVehicleType(vehicle, $event)" />
                      </div>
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
                  <div class="picker-field">
                    <span>Type</span>
                    <app-mobile-picker
                      ariaLabel="Vehicle type"
                      [options]="vehicleTypePickerOptions()"
                      [value]="newVehicleType"
                      (valueChange)="setNewVehicleType($event)" />
                  </div>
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
            <div class="picker-field">
              <span>Flat</span>
              <app-mobile-picker
                ariaLabel="Flat"
                [options]="accountFlatPickerOptions()"
                [value]="accountFlatId"
                (valueChange)="selectAccountFlat($event)" />
            </div>
            <div class="picker-field">
              <span>Resident type</span>
              <app-mobile-picker
                ariaLabel="Resident type"
                [options]="residentTypePickerOptions()"
                [value]="accountResidentType"
                (valueChange)="selectAccountResidentType($event)" />
            </div>
            <div class="picker-field">
              <span>Gender</span>
              <app-mobile-picker
                ariaLabel="Gender"
                [options]="genderPickerOptions()"
                [value]="accountGender"
                (valueChange)="selectAccountGender($event)" />
            </div>
            <label>Resident name<input [(ngModel)]="accountName" placeholder="Full name"></label>
            <label>Phone number<input [(ngModel)]="accountPhone" inputmode="tel" placeholder="+91 98765 43210"></label>
            <label>Username<input [(ngModel)]="accountUsername" autocomplete="off" placeholder="e.g. amit.patil"></label>
            <label>Password<input [(ngModel)]="accountPassword" type="password" autocomplete="new-password" [placeholder]="editingAccountId ? 'Leave blank to keep current' : 'At least 6 characters'"></label>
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
  auth = inject(AuthService);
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
  accountGender = '';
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

  async addPhase(): Promise<void> {
    const name = this.phaseName.trim();
    if (!name) return;
    const next = structuredClone(this.data.data());
    next.phases.push({ id: `phase-${Date.now()}`, name });
    if (await this.persist(next, 'Phase added.')) this.phaseName = '';
  }

  async renamePhase(id: string, current: string): Promise<void> {
    const name = window.prompt('Phase name', current)?.trim();
    if (!name) return;
    const next = structuredClone(this.data.data());
    const phase = next.phases.find((item) => item.id === id);
    if (phase) phase.name = name;
    await this.persist(next, 'Phase renamed.');
  }

  async deletePhase(id: string): Promise<void> {
    if (!window.confirm('Delete this phase and all its wings and flats?')) return;
    const next = structuredClone(this.data.data());
    const wingIds = new Set(next.wings.filter((wing) => wing.phaseId === id).map((wing) => wing.id));
    next.phases = next.phases.filter((phase) => phase.id !== id);
    next.wings = next.wings.filter((wing) => wing.phaseId !== id);
    next.flats = next.flats.filter((flat) => !wingIds.has(flat.wingId) && flat.phaseId !== id);
    await this.persist(next, 'Phase deleted.');
  }

  selectedWings() {
    return this.data.data().wings.filter((wing) => wing.phaseId === this.selectedPhaseId);
  }

  async addWing(): Promise<void> {
    const name = this.wingName.trim();
    if (!name || !this.selectedPhaseId) return;
    const next = structuredClone(this.data.data());
    next.wings.push({
      id: `wing-${Date.now()}`,
      phaseId: this.selectedPhaseId,
      name,
      totalFloors: Math.max(1, Number(this.floorCount)),
    });
    if (await this.persist(next, 'Wing added.')) this.wingName = '';
  }

  async editWing(id: string, currentName: string, currentFloors: number): Promise<void> {
    const name = window.prompt('Wing name', currentName)?.trim();
    const floors = window.prompt('Number of floors', String(currentFloors));
    if (!name || !floors) return;
    const next = structuredClone(this.data.data());
    const wing = next.wings.find((item) => item.id === id);
    if (wing) {
      wing.name = name;
      wing.totalFloors = Math.max(1, Number(floors));
    }
    await this.persist(next, 'Wing updated.');
  }

  async deleteWing(id: string): Promise<void> {
    if (!window.confirm('Delete this wing and all its flats?')) return;
    const next = structuredClone(this.data.data());
    next.wings = next.wings.filter((wing) => wing.id !== id);
    next.flats = next.flats.filter((flat) => flat.wingId !== id);
    await this.persist(next, 'Wing deleted.');
  }

  generateWings() {
    return this.data.data().wings.filter((wing) => wing.phaseId === this.generatePhaseId);
  }

  phasePickerOptions(): MobilePickerOption[] {
    return this.data.data().phases.map((phase) => ({ value: phase.id, label: phase.name }));
  }

  generateWingPickerOptions(): MobilePickerOption[] {
    return this.generateWings().map((wing) => ({ value: wing.id, label: wing.name }));
  }

  floorPickerOptions(): MobilePickerOption[] {
    return this.floorOptions().map((floor) => ({ value: floor, label: String(floor) }));
  }

  unitPickerOptions(): MobilePickerOption[] {
    return [1, 2].map((units) => ({ value: units, label: String(units) }));
  }

  flatTypePickerOptions(): MobilePickerOption[] {
    return ['1 BHK', '2 BHK'].map((type) => ({ value: type, label: type }));
  }

  vehicleFlatPickerOptions(): MobilePickerOption[] {
    return [
      { value: '', label: 'Choose a flat' },
      ...this.data.data().flats.map((flat) => ({
        value: flat.id,
        label: `${flat.flatNo} - ${flat.ownerName}`,
      })),
    ];
  }

  accountFlatPickerOptions(): MobilePickerOption[] {
    return [
      { value: '', label: 'Select flat' },
      ...this.data.data().flats.map((flat) => ({
        value: flat.id,
        label: `${flat.flatNo} - ${flat.ownerName || 'No owner assigned'}`,
      })),
    ];
  }

  vehicleTypePickerOptions(): MobilePickerOption[] {
    return [
      { value: '2W', label: '2W' },
      { value: '4W', label: '4W' },
    ];
  }

  residentTypePickerOptions(): MobilePickerOption[] {
    return [
      { value: 'Owner', label: 'Owner' },
      { value: 'Tenant', label: 'Tenant' },
    ];
  }

  genderPickerOptions(): MobilePickerOption[] {
    return [
      { value: '', label: 'Not specified' },
      { value: 'Male', label: 'Male' },
      { value: 'Female', label: 'Female' },
      { value: 'Other', label: 'Other' },
    ];
  }

  selectVehicleFlat(value: MobilePickerValue): void {
    this.selectedFlatId = String(value);
    this.loadFlat();
  }

  setVehicleType(vehicle: Vehicle, value: MobilePickerValue): void {
    if (value === '2W' || value === '4W') vehicle.type = value;
  }

  setNewVehicleType(value: MobilePickerValue): void {
    if (value === '2W' || value === '4W') this.newVehicleType = value;
  }

  selectAccountFlat(value: MobilePickerValue): void {
    this.accountFlatId = String(value);
    this.loadAccountFlat();
  }

  selectAccountResidentType(value: MobilePickerValue): void {
    if (value !== 'Owner' && value !== 'Tenant') return;
    this.accountResidentType = value;
    this.loadAccountFlat();
  }

  selectAccountGender(value: MobilePickerValue): void {
    this.accountGender = String(value);
  }

  selectWingPhase(value: MobilePickerValue): void {
    this.selectedPhaseId = String(value);
  }

  selectGeneratePhase(value: MobilePickerValue): void {
    this.generatePhaseId = String(value);
    this.onGeneratePhaseChange();
  }

  selectGenerateWing(value: MobilePickerValue): void {
    this.generateWingId = String(value);
  }

  selectGenerateFloorCount(value: MobilePickerValue): void {
    this.generateFloorCount = Number(value);
  }

  selectUnitsPerFloor(value: MobilePickerValue): void {
    this.unitsPerFloor = Number(value);
  }

  selectGenerateFlatType(value: MobilePickerValue): void {
    if (value === '1 BHK' || value === '2 BHK') this.generateFlatType = value;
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

  async generateFlats(): Promise<void> {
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
          ownerGender: '',
          isOwnerLiving: true,
          tenantName: '',
          tenantPhone: '',
          tenantGender: '',
          vehicles: [],
        });
      }
    }
    await this.persist(next, 'Flats generated.');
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

  async saveFlat(): Promise<void> {
    const flat = this.editingFlat();
    if (!flat) return;
    const next = structuredClone(this.data.data());
    const index = next.flats.findIndex((item) => item.id === flat.id);
    if (index >= 0) next.flats[index] = flat;
    await this.persist(next, 'Member details saved.');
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

  async saveAccount(): Promise<void> {
    const password = this.accountPassword.trim();
    if (!this.accountFlatId || !this.accountName.trim() || !this.accountPhone.trim() ||
      !this.accountUsername.trim() || (!this.editingAccountId && !password)) {
      this.notify('Complete every resident account field.');
      return;
    }
    if (password && password.length < 6) {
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
      flat.ownerGender = this.accountGender;
      flat.isOwnerLiving = !flat.tenantName.trim();
    } else {
      flat.tenantName = this.accountName.trim();
      flat.tenantPhone = this.accountPhone.trim();
      flat.tenantGender = this.accountGender;
      flat.isOwnerLiving = false;
    }

    const isEditing = Boolean(this.editingAccountId);
    const accountId = this.editingAccountId || `member-${Date.now()}`;
    if (isEditing) {
      const account = next.memberAccounts.find((item) => item.id === this.editingAccountId);
      if (account) {
        const previousUsername = account.username;
        Object.assign(account, {
          flatId: this.accountFlatId,
          residentType: this.accountResidentType,
          residentName: this.accountName.trim(),
          phone: this.accountPhone.trim(),
          username,
          active: true,
        });
        if (previousUsername.toLowerCase() !== username) {
          for (const notification of next.notifications) {
            if (notification.targetUsername.toLowerCase() === previousUsername.toLowerCase()) {
              notification.targetUsername = username;
            }
          }
        }
      }
    } else {
      next.memberAccounts.push({
        id: accountId,
        flatId: this.accountFlatId,
        residentType: this.accountResidentType,
        residentName: this.accountName.trim(),
        phone: this.accountPhone.trim(),
        username,
        active: true,
      });
      const createdAt = new Date().toISOString();
      next.notifications ??= [];
      next.notifications.push(
        {
          id: `notification-admin-${Date.now()}`,
          targetUsername: this.auth.user()?.username ?? '',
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

    const passwordChanges = password ? { [accountId]: password } : undefined;
    if (await this.persist(next, isEditing ? 'Member account updated.' : 'Member account created.', passwordChanges)) {
      this.resetAccountForm();
    }
  }

  editAccount(account: MemberAccount): void {
    this.editingAccountId = account.id;
    this.accountFlatId = account.flatId;
    this.accountResidentType = account.residentType;
    this.accountName = account.residentName;
    this.accountPhone = account.phone;
    const flat = this.data.data().flats.find((item) => item.id === account.flatId);
    this.accountGender = flat
      ? account.residentType === 'Owner' ? flat.ownerGender ?? '' : flat.tenantGender ?? ''
      : '';
    this.accountUsername = account.username;
    this.accountPassword = '';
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
    this.accountGender = this.accountResidentType === 'Owner' ? flat.ownerGender ?? '' : flat.tenantGender ?? '';
    this.accountUsername = '';
    this.accountPassword = '';
  }

  async toggleAccount(id: string): Promise<void> {
    const next = structuredClone(this.data.data());
    const account = next.memberAccounts.find((item) => item.id === id);
    if (!account) return;
    account.active = !account.active;
    await this.persist(next, account.active ? 'Member account enabled.' : 'Member account disabled.');
  }

  resetAccountForm(): void {
    this.editingAccountId = '';
    this.accountFlatId = '';
    this.accountResidentType = 'Owner';
    this.accountGender = '';
    this.accountName = '';
    this.accountPhone = '';
    this.accountUsername = '';
    this.accountPassword = '';
  }

  private resetAccountCredentials(): void {
    this.editingAccountId = '';
    this.accountGender = '';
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
    void file.text().then(async (text) => {
      try {
        await this.data.importJson(text);
        this.ownerColor = this.data.data().residentColors.owner;
        this.tenantColor = this.data.data().residentColors.tenant;
        this.notify('Backup imported.');
      } catch (error) {
        this.notify(error instanceof Error ? error.message : 'Import failed.');
      }
    });
  }

  async saveResidentColors(): Promise<void> {
    const next = structuredClone(this.data.data());
    next.residentColors = { owner: this.ownerColor, tenant: this.tenantColor };
    await this.persist(next, 'Directory colors saved.');
  }

  private async persist(
    next: SocietyData,
    successMessage: string,
    passwordChanges?: Record<string, string>,
  ): Promise<boolean> {
    try {
      await this.data.save(next, passwordChanges);
      this.notify(successMessage);
      return true;
    } catch (error) {
      this.notify(this.errorMessage(error));
      return false;
    }
  }

  private errorMessage(error: unknown): string {
    if (error instanceof Error && 'error' in error) {
      const body = error.error as { message?: unknown; errors?: Record<string, string[]> };
      if (typeof body?.message === 'string') return body.message;
      if (body?.errors) return Object.values(body.errors).flat().join(' ');
    }
    return error instanceof Error ? `Save failed: ${error.message}` : 'Save failed.';
  }
}
