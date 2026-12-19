import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { AuthService } from '../../core/services/auth.service';
import { Flat } from '../../core/models/society.models';
import { MobilePickerComponent, MobilePickerOption, MobilePickerValue } from '../../shared/mobile-picker/mobile-picker';

@Component({
  standalone: true,
  imports: [FormsModule, MobilePickerComponent],
  template: `
    <main class="page directory-page">
      <header class="directory-heading">
        <div>
          <p class="eyebrow">Monica Classic Apartment</p>
          <h1>Resident directory</h1>
          <p>{{ auth.user()?.role === 'member'
            ? 'Residents from your phase and wing.'
            : 'Find a resident by phase, wing, floor, or flat type.' }}</p>
        </div>
        <div class="directory-total">
          <strong>{{ filteredFlats().length }}</strong>
          <span>of {{ data.visibleFlats().length }} flats</span>
        </div>
      </header>

      @if (auth.user()?.role !== 'member') {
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
          <div class="picker-field">
            <span>Phase</span>
            <app-mobile-picker
              ariaLabel="Phase"
              [options]="phasePickerOptions()"
              [value]="phaseId()"
              (valueChange)="selectPhase($event)" />
          </div>
          <div class="picker-field">
            <span>Wing</span>
            <app-mobile-picker
              ariaLabel="Wing"
              [options]="wingPickerOptions()"
              [value]="wingId()"
              (valueChange)="selectWing($event)" />
          </div>
          <div class="picker-field">
            <span>Floor</span>
            <app-mobile-picker
              ariaLabel="Floor"
              [options]="floorPickerOptions()"
              [value]="floor()"
              (valueChange)="selectFloor($event)" />
          </div>
          <div class="picker-field">
            <span>Flat type</span>
            <app-mobile-picker
              ariaLabel="Flat type"
              [options]="flatTypePickerOptions()"
              [value]="flatType()"
              (valueChange)="selectFlatType($event)" />
          </div>
        </div>
      </section>
      }

      <div class="directory-results-heading">
        <div><h2>Residents</h2><p>{{ filteredFlats().length }} matching flats</p></div>
        @if (filteredFlats().length) {
          <div class="mobile-flat-navigation" role="group" aria-label="Flat navigation">
            <button type="button" aria-label="Previous flat" [disabled]="mobileFlatIndex() === 0" (click)="previousFlat()">‹</button>
            <span aria-live="polite"><strong>{{ mobileFlatIndex() + 1 }}</strong> of {{ filteredFlats().length }}<small>Swipe to browse</small></span>
            <button type="button" aria-label="Next flat" [disabled]="mobileFlatIndex() >= filteredFlats().length - 1" (click)="nextFlat()">›</button>
          </div>
        }
      </div>

      <section class="directory-grid">
        @for (flat of filteredFlats(); track flat.id; let index = $index) {
          <article
            class="directory-card"
            [class.tenant-flat]="!flat.isOwnerLiving"
            [class.mobile-active]="index === mobileFlatIndex()"
            [class.slide-next-a]="index === mobileFlatIndex() && mobileTransition() === 'next-a'"
            [class.slide-next-b]="index === mobileFlatIndex() && mobileTransition() === 'next-b'"
            [class.slide-previous-a]="index === mobileFlatIndex() && mobileTransition() === 'previous-a'"
            [class.slide-previous-b]="index === mobileFlatIndex() && mobileTransition() === 'previous-b'"
            [style.--resident-color]="residentColor(flat.isOwnerLiving)"
            (pointerdown)="startSwipe($event)"
            (pointerup)="finishSwipe($event)"
            (pointercancel)="cancelSwipe()">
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
        @if (!filteredFlats().length) {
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
  readonly auth = inject(AuthService);
  readonly vehicleTypes = ['2W', '4W'] as const;
  private readonly sequenceCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  readonly mobileFlatIndex = signal(0);
  readonly mobileTransition = signal<'' | 'next-a' | 'next-b' | 'previous-a' | 'previous-b'>('');
  private swipeStartX: number | null = null;
  private transitionSequence = 0;
  readonly phaseId = signal('');
  readonly wingId = signal('');
  readonly floor = signal<number | ''>('');
  readonly flatType = signal('');
  expandedVehicleGroups = signal<string[]>([]);

  constructor() {
    const user = this.auth.user();
    if (user?.role !== 'member' || !user.flatId) return;

    const flat = this.data.visibleFlats().find((item) => item.id === user.flatId);
    if (!flat) return;
    this.phaseId.set(flat.phaseId);
    this.wingId.set(flat.wingId);
  }

  readonly phaseNames = computed(() =>
    new Map(this.data.data().phases.map((phase) => [phase.id, phase.name])),
  );
  readonly wingNames = computed(() =>
    new Map(this.data.data().wings.map((wing) => [wing.id, wing.name])),
  );
  readonly orderedPhases = computed(() =>
    [...this.data.data().phases].sort((first, second) =>
      this.sequenceCollator.compare(first.name, second.name),
    ),
  );
  readonly wings = computed(() =>
    this.data.data().wings
      .filter((wing) => !this.phaseId() || wing.phaseId === this.phaseId())
      .sort((first, second) => this.sequenceCollator.compare(first.name, second.name)),
  );
  readonly floors = computed(() => {
    if (!this.wingId()) return [];
    const wing = this.data.data().wings.find((item) => item.id === this.wingId());
    return wing ? Array.from({ length: wing.totalFloors }, (_, index) => index + 1) : [];
  });
  readonly hasFilters = computed(() =>
    Boolean(this.phaseId() || this.wingId() || this.floor() !== '' || this.flatType()),
  );
  readonly filteredFlats = computed(() => {
    const data = this.data.data();
    const phaseId = this.phaseId();
    const wingId = this.wingId();
    const floor = this.floor();
    const flatType = this.flatType();
    const phaseNames = this.phaseNames();
    const wingNames = this.wingNames();
    const user = this.auth.user();
    const memberFlatId = user?.role === 'member' ? user.flatId : undefined;

    const flats = this.data.visibleFlats()
      .filter((flat) =>
        (!phaseId || flat.phaseId === phaseId) &&
        (!wingId || flat.wingId === wingId) &&
        (floor === '' || flat.floorNumber === floor) &&
        (!flatType || flat.flatType === flatType),
      )
      .sort((first, second) =>
        this.sequenceCollator.compare(phaseNames.get(first.phaseId) ?? 'Phase', phaseNames.get(second.phaseId) ?? 'Phase') ||
        this.sequenceCollator.compare(wingNames.get(first.wingId) ?? 'Wing', wingNames.get(second.wingId) ?? 'Wing') ||
        first.floorNumber - second.floorNumber ||
        this.sequenceCollator.compare(first.flatNo, second.flatNo),
      );

    const memberFlatIndex = memberFlatId
      ? flats.findIndex((flat) => flat.id === memberFlatId)
      : -1;
    if (memberFlatIndex > 0) {
      const [memberFlat] = flats.splice(memberFlatIndex, 1);
      if (memberFlat) flats.unshift(memberFlat);
    }
    return flats;
  });

  phasePickerOptions(): MobilePickerOption[] {
    return [
      { value: '', label: 'All phases' },
      ...this.orderedPhases().map((phase) => ({ value: phase.id, label: phase.name })),
    ];
  }

  wingPickerOptions(): MobilePickerOption[] {
    return [
      { value: '', label: 'All wings' },
      ...this.wings().map((wing) => ({ value: wing.id, label: wing.name })),
    ];
  }

  floorPickerOptions(): MobilePickerOption[] {
    return [
      { value: '', label: 'All floors' },
      ...this.floors().map((number) => ({ value: String(number), label: `Floor ${number}` })),
    ];
  }

  flatTypePickerOptions(): MobilePickerOption[] {
    return [
      { value: '', label: 'All types' },
      { value: '1 BHK', label: '1 BHK' },
      { value: '2 BHK', label: '2 BHK' },
    ];
  }

  selectPhase(value: MobilePickerValue): void {
    this.onPhase(String(value));
  }

  selectWing(value: MobilePickerValue): void {
    this.onWing(String(value));
  }

  selectFloor(value: MobilePickerValue): void {
    this.setFloor(String(value));
  }

  selectFlatType(value: MobilePickerValue): void {
    this.setFlatType(String(value));
  }

  onPhase(phaseId: string): void {
    this.phaseId.set(phaseId);
    this.wingId.set('');
    this.floor.set('');
    this.resetMobileIndex();
  }

  onWing(wingId: string): void {
    this.wingId.set(wingId);
    this.floor.set('');
    this.resetMobileIndex();
  }

  setFloor(value: string): void {
    this.floor.set(value === '' ? '' : Number(value));
    this.resetMobileIndex();
  }

  setFlatType(flatType: string): void {
    this.flatType.set(flatType);
    this.resetMobileIndex();
  }

  resetMobileIndex(): void {
    this.mobileFlatIndex.set(0);
    this.mobileTransition.set('');
  }

  clearFilters(): void {
    this.phaseId.set('');
    this.wingId.set('');
    this.floor.set('');
    this.flatType.set('');
    this.resetMobileIndex();
  }

  previousFlat(): void {
    const index = this.mobileFlatIndex();
    if (index === 0) return;
    this.setTransition('previous');
    this.mobileFlatIndex.set(index - 1);
  }

  nextFlat(): void {
    const count = this.filteredFlats().length;
    if (!count) return;
    const lastIndex = count - 1;
    const index = this.mobileFlatIndex();
    if (index >= lastIndex) return;
    this.setTransition('next');
    this.mobileFlatIndex.set(index + 1);
  }

  private setTransition(direction: 'next' | 'previous'): void {
    const variant = this.transitionSequence++ % 2 === 0 ? 'a' : 'b';
    this.mobileTransition.set(direction === 'next' ? `next-${variant}` : `previous-${variant}`);
  }

  startSwipe(event: PointerEvent): void {
    if (event.pointerType !== 'touch') return;
    if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea')) return;
    this.swipeStartX = event.clientX;
  }

  finishSwipe(event: PointerEvent): void {
    if (this.swipeStartX === null) return;
    const distance = event.clientX - this.swipeStartX;
    this.swipeStartX = null;
    if (Math.abs(distance) < 55) return;
    if (distance < 0) this.nextFlat();
    else this.previousFlat();
  }

  cancelSwipe(): void {
    this.swipeStartX = null;
  }

  phaseName(flat: Flat): string {
    return this.phaseNames().get(flat.phaseId) ?? 'Phase';
  }

  wingName(flat: Flat): string {
    return this.wingNames().get(flat.wingId) ?? 'Wing';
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
}
