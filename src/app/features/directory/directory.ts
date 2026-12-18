import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { Flat } from '../../core/models/society.models';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="page directory-page">
      <header class="directory-heading">
        <div>
          <p class="eyebrow">Monica Classic Apartment</p>
          <h1>Resident directory</h1>
          <p>Find a resident by phase, wing, floor, or flat type.</p>
        </div>
        <div class="directory-total">
          <strong>{{ filtered().length }}</strong>
          <span>of {{ data.data().flats.length }} flats</span>
        </div>
      </header>

      <section class="directory-filters">
        <div class="directory-filter-heading">
          <div>
            <span class="filter-symbol">☷</span>
            <div><h2>Filter flats</h2><p>Narrow the directory to a building area.</p></div>
          </div>
          @if (hasFilters()) {
            <button type="button" class="clear-filters" (click)="clearFilters()">Clear filters</button>
          }
        </div>
        <div class="directory-filter-grid">
          <label>Phase
            <select [(ngModel)]="phaseId" (ngModelChange)="onPhase()">
              <option value="">All phases</option>
              @for (phase of orderedPhases(); track phase.id) { <option [value]="phase.id">{{ phase.name }}</option> }
            </select>
          </label>
          <label>Wing
            <select [(ngModel)]="wingId" (ngModelChange)="clearFloor()">
              <option value="">All wings</option>
              @for (wing of wings(); track wing.id) { <option [value]="wing.id">{{ wing.name }}</option> }
            </select>
          </label>
          <label>Floor
            <select [(ngModel)]="floor">
              <option value="">All floors</option>
              @for (number of floors(); track number) { <option [value]="number">Floor {{ number }}</option> }
            </select>
          </label>
          <label>Flat type
            <select [(ngModel)]="flatType">
              <option value="">All types</option>
              <option value="1 BHK">1 BHK</option>
              <option value="2 BHK">2 BHK</option>
            </select>
          </label>
        </div>
      </section>

      <div class="directory-results-heading">
        <div><h2>Residents</h2><p>{{ filtered().length }} matching flats</p></div>
      </div>

      <section class="directory-grid">
        @for (flat of filtered(); track flat.id) {
          <article class="directory-card" [class.tenant-flat]="!flat.isOwnerLiving" [style.--resident-color]="residentColor(flat.isOwnerLiving)">
            <div class="directory-card-header">
              <div class="directory-flat-id">
                <span>FLAT</span>
                <strong>{{ flat.flatNo }}</strong>
              </div>
              <span class="directory-flat-type">{{ flat.flatType }}</span>
            </div>

            <div class="directory-location">
              <span>{{ phaseName(flat) }}</span><b>›</b><span>{{ wingName(flat) }}</span><b>›</b><span>Floor {{ flat.floorNumber }}</span>
            </div>

            <div class="directory-resident">
              <div class="directory-avatar" [class.tenant-avatar]="!flat.isOwnerLiving">{{ initials(data.getResident(flat)) }}</div>
              <div class="directory-resident-copy">
                <span>{{ flat.isOwnerLiving ? 'OWNER OCCUPIED' : 'CURRENT TENANT' }}</span>
                <strong>{{ data.getResident(flat) || 'Resident not added' }}</strong>
              </div>
              <span class="directory-status" [class.tenant]="!flat.isOwnerLiving">{{ flat.isOwnerLiving ? 'Owner' : 'Tenant' }}</span>
            </div>

            @if (!flat.isOwnerLiving && flat.ownerName) {
              <div class="directory-owner-row" [style.--owner-color]="data.data().residentColors.owner">
                <div class="directory-owner-avatar">{{ initials(flat.ownerName) }}</div>
                <div class="directory-owner-copy">
                  <span>FLAT OWNER</span>
                  <strong>{{ flat.ownerName }}</strong>
                </div>
                @if (flat.ownerPhone && !samePhoneNumber(flat.ownerPhone, data.getPhone(flat))) {
                  <a class="directory-owner-call" [href]="'tel:' + flat.ownerPhone" [attr.aria-label]="'Call flat owner ' + flat.ownerName">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="M7.1 3.8 9.5 3c.8-.2 1.6.2 1.9 1l1 2.4c.3.7.1 1.5-.5 2l-1.3 1a14 14 0 0 0 4 4l1-1.3c.5-.6 1.3-.8 2-.5l2.4 1c.8.3 1.2 1.1 1 1.9l-.8 2.4c-.3.8-1 1.3-1.9 1.3C10 18.2 5.8 14 5.8 7.7c0-.9.5-1.6 1.3-1.9Z"></path>
                    </svg>
                    <span>{{ flat.ownerPhone }}</span>
                  </a>
                } @else if (flat.ownerPhone) {
                  <span class="directory-shared-phone">Same contact</span>
                }
              </div>
            }

            <div class="directory-card-footer">
              <div class="directory-vehicles">
                <span class="directory-label">VEHICLES</span>
                <div class="vehicle-type-counts">
                  @for (type of vehicleTypes; track type) {
                    @if (vehicleCount(flat, type) > 0) {
                      <button
                        type="button"
                        class="vehicle-count-button"
                        [class.expanded]="isVehicleExpanded(flat.id, type)"
                        [attr.aria-expanded]="isVehicleExpanded(flat.id, type)"
                        [attr.aria-controls]="'vehicle-details-' + flat.id + '-' + type"
                        (click)="toggleVehicleDetails(flat.id, type)">
                        <b>{{ type }}</b><strong>{{ vehicleCount(flat, type) }}</strong><span>{{ vehicleCount(flat, type) === 1 ? 'vehicle' : 'vehicles' }}</span>
                        <span class="count-chevron" aria-hidden="true">{{ isVehicleExpanded(flat.id, type) ? '−' : '+' }}</span>
                      </button>
                    }
                  }
                  @if (!flat.vehicles.length) { <span class="muted-chip">None registered</span> }
                </div>
                @for (type of vehicleTypes; track type) {
                  @if (isVehicleExpanded(flat.id, type)) {
                    <div class="vehicle-detail-list" [id]="'vehicle-details-' + flat.id + '-' + type">
                      @for (vehicle of vehiclesOfType(flat, type); track vehicle.id) {
                        <article class="vehicle-detail">
                          @if (vehicle.photoDataUrl) {
                            <img class="vehicle-photo" [src]="vehicle.photoDataUrl" [alt]="(vehicle.name || vehicle.type + ' vehicle') + ' photo'">
                          } @else {
                            <div class="vehicle-photo-placeholder" aria-hidden="true">{{ vehicle.type }}</div>
                          }
                          <div class="vehicle-detail-copy">
                            <span>{{ vehicle.type }} vehicle</span>
                            <strong>{{ vehicle.name || 'Vehicle name not added' }}</strong>
                            <code>{{ vehicle.vehicleNumber }}</code>
                            <small>Registered to {{ data.getResident(flat) || 'resident not added' }}</small>
                          </div>
                        </article>
                      }
                    </div>
                  }
                }
              </div>
              @if (data.getPhone(flat)) {
                <a class="directory-call" [href]="'tel:' + data.getPhone(flat)" [attr.aria-label]="'Call ' + data.getResident(flat)">
                  <span class="directory-phone-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" focusable="false">
                      <path d="M7.1 3.8 9.5 3c.8-.2 1.6.2 1.9 1l1 2.4c.3.7.1 1.5-.5 2l-1.3 1a14 14 0 0 0 4 4l1-1.3c.5-.6 1.3-.8 2-.5l2.4 1c.8.3 1.2 1.1 1 1.9l-.8 2.4c-.3.8-1 1.3-1.9 1.3C10 18.2 5.8 14 5.8 7.7c0-.9.5-1.6 1.3-1.9Z"></path>
                    </svg>
                  </span>
                  <span class="directory-call-copy"><span>Call resident</span><strong>{{ data.getPhone(flat) }}</strong></span>
                </a>
              } @else {
                <span class="directory-no-phone">No phone listed</span>
              }
            </div>
          </article>
        }
        @if (!filtered().length) {
          <div class="directory-empty">
            <span>⌕</span>
            <strong>No flats found</strong>
            <p>Try clearing one or more filters to see residents.</p>
            <button class="button" (click)="clearFilters()">Clear filters</button>
          </div>
        }
      </section>
    </main>
  `,
})
export class DirectoryComponent {
  data = inject(DataService);
  readonly vehicleTypes = ['2W', '4W'] as const;
  private readonly sequenceCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  phaseId = '';
  wingId = '';
  floor: number | '' = '';
  flatType = '';
  expandedVehicleGroups = signal<string[]>([]);

  orderedPhases() {
    return [...this.data.data().phases].sort((first, second) =>
      this.sequenceCollator.compare(first.name, second.name),
    );
  }

  wings() {
    return this.data.data().wings
      .filter((wing) => !this.phaseId || wing.phaseId === this.phaseId)
      .sort((first, second) => this.sequenceCollator.compare(first.name, second.name));
  }

  floors(): number[] {
    if (!this.wingId) return [];
    const wing = this.data.data().wings.find((item) => item.id === this.wingId);
    return wing ? Array.from({ length: wing.totalFloors }, (_, index) => index + 1) : [];
  }

  onPhase(): void {
    this.wingId = '';
    this.floor = '';
  }

  clearFloor(): void {
    this.floor = '';
  }

  clearFilters(): void {
    this.phaseId = '';
    this.wingId = '';
    this.floor = '';
    this.flatType = '';
  }

  hasFilters(): boolean {
    return Boolean(this.phaseId || this.wingId || this.floor !== '' || this.flatType);
  }

  phaseName(flat: Flat): string {
    return this.data.data().phases.find((phase) => phase.id === flat.phaseId)?.name ?? 'Phase';
  }

  wingName(flat: Flat): string {
    return this.data.data().wings.find((wing) => wing.id === flat.wingId)?.name ?? 'Wing';
  }

  initials(name: string): string {
    return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?';
  }

  residentColor(isOwnerLiving: boolean): string {
    const colors = this.data.data().residentColors;
    return isOwnerLiving ? colors.owner : colors.tenant;
  }

  samePhoneNumber(first: string, second: string): boolean {
    const firstDigits = first.replace(/\D/g, '');
    const secondDigits = second.replace(/\D/g, '');
    if (!firstDigits || !secondDigits) return false;
    return firstDigits === secondDigits ||
      (firstDigits.length >= 10 && secondDigits.length >= 10 &&
        firstDigits.slice(-10) === secondDigits.slice(-10));
  }

  vehicleCount(flat: Flat, type: '2W' | '4W'): number {
    return flat.vehicles.filter((vehicle) => vehicle.type === type).length;
  }

  vehiclesOfType(flat: Flat, type: '2W' | '4W') {
    return flat.vehicles.filter((vehicle) => vehicle.type === type);
  }

  isVehicleExpanded(flatId: string, type: '2W' | '4W'): boolean {
    return this.expandedVehicleGroups().includes(`${flatId}:${type}`);
  }

  toggleVehicleDetails(flatId: string, type: '2W' | '4W'): void {
    const key = `${flatId}:${type}`;
    this.expandedVehicleGroups.update((expanded) =>
      expanded.includes(key) ? expanded.filter((item) => item !== key) : [...expanded, key],
    );
  }

  filtered(): Flat[] {
    return this.data.data().flats
      .filter((flat) =>
        (!this.phaseId || flat.phaseId === this.phaseId) &&
        (!this.wingId || flat.wingId === this.wingId) &&
        (this.floor === '' || flat.floorNumber === Number(this.floor)) &&
        (!this.flatType || flat.flatType === this.flatType),
      )
      .sort((first, second) =>
        this.sequenceCollator.compare(this.phaseName(first), this.phaseName(second)) ||
        this.sequenceCollator.compare(this.wingName(first), this.wingName(second)) ||
        first.floorNumber - second.floorNumber ||
        this.sequenceCollator.compare(first.flatNo, second.flatNo),
      );
  }
}
