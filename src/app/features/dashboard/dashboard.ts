import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../core/services/data.service';
import { AuthService } from '../../core/services/auth.service';
import { Flat, Vehicle } from '../../core/models/society.models';

interface FlatSearchResult {
  flat: Flat;
  matchedBy: string[];
  matchingVehicles: Vehicle[];
}

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="page dashboard-page">
      <section class="hero dashboard-search-hero">
        <div>
          <p class="eyebrow">{{ auth.user()?.role === 'member' ? 'Your phase & wing' : 'Society search' }}</p>
          <h1>{{ auth.user()?.role === 'member' ? 'Your wing at a glance' : 'Find a resident or vehicle' }}</h1>
          <p>{{ auth.user()?.role === 'member'
            ? 'Quick updates from your flat and neighbors.'
            : 'Search by name, flat number, contact number, or vehicle registration.' }}</p>
        </div>
        <div class="search-box dashboard-search-box">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input
            [(ngModel)]="query"
            (ngModelChange)="search()"
            aria-label="Search residents, flats, phone numbers, or vehicles"
            placeholder="Try a name, A-101, phone, or MH12AB1234">
          @if (query) {
            <button type="button" class="clear-search" aria-label="Clear search" (click)="clearSearch()">×</button>
          }
        </div>
      </section>

      <section class="stats-grid">
        <article><span>Total Flats</span><strong>{{ data.visibleFlats().length }}</strong></article>
        <article><span>Owner occupied</span><strong>{{ ownerCount() }}</strong></article>
        <article><span>Tenant occupied</span><strong>{{ tenantCount() }}</strong></article>
        <article><span>Registered vehicles</span><strong>{{ vehicleCount() }}</strong></article>
      </section>

      @if (query.trim().length >= 2) {
        <section class="dashboard-results">
          <div class="section-heading dashboard-results-heading">
            <div>
              <h2>Search results</h2>
              <p>{{ results().length }} matching flats</p>
            </div>
            <span class="result-query">{{ query.trim() }}</span>
          </div>
          @if (!results().length) {
            <div class="empty-state">
              <strong>No matching residents or vehicles</strong>
              <p>Check the spelling or try a flat number, phone digits, or part of a plate number.</p>
            </div>
          }
          @for (result of results(); track result.flat.id) {
            <article class="dashboard-result-card">
              <div class="dashboard-result-top">
                <div>
                  <span class="dashboard-match-label">{{ result.matchedBy.join(' · ') }}</span>
                  <h2>{{ result.flat.flatNo }} <span>{{ result.flat.flatType }}</span></h2>
                </div>
                <span class="directory-status"
                  [class.tenant]="!result.flat.isOwnerLiving"
                  [style.--resident-color]="residentColor(result.flat.isOwnerLiving)">
                  {{ result.flat.isOwnerLiving ? 'Owner occupied' : 'Tenant occupied' }}
                </span>
              </div>

              <div class="dashboard-result-location">
                <span>{{ getPhase(result.flat) }}</span><b>›</b><span>{{ getWing(result.flat) }}</span><b>›</b><span>Floor {{ result.flat.floorNumber }}</span>
              </div>

              <div class="dashboard-people">
                <div class="dashboard-person">
                  <div class="directory-avatar" [class.tenant-avatar]="!result.flat.isOwnerLiving"
                    [style.--resident-color]="residentColor(result.flat.isOwnerLiving)">
                    {{ initials(data.getResident(result.flat)) }}
                  </div>
                  <div class="dashboard-person-copy">
                    <span>{{ result.flat.isOwnerLiving ? 'OWNER / CURRENT RESIDENT' : 'CURRENT TENANT' }}</span>
                    <strong>{{ data.getResident(result.flat) || 'Resident details not added' }}</strong>
                  </div>
                  @if (data.getPhone(result.flat)) {
                    <a class="dashboard-phone-link" [href]="'tel:' + data.getPhone(result.flat)">
                      <span aria-hidden="true">☎</span>{{ data.getPhone(result.flat) }}
                    </a>
                  }
                </div>
                @if (!result.flat.isOwnerLiving && result.flat.ownerName) {
                  <div class="dashboard-person secondary-person">
                    <div class="directory-avatar owner-avatar" [style.--resident-color]="residentColor(true)">
                      {{ initials(result.flat.ownerName) }}
                    </div>
                    <div class="dashboard-person-copy">
                      <span>FLAT OWNER</span>
                      <strong>{{ result.flat.ownerName }}</strong>
                    </div>
                    @if (result.flat.ownerPhone && !samePhoneNumber(result.flat.ownerPhone, data.getPhone(result.flat))) {
                      <a class="dashboard-phone-link owner-phone-link" [href]="'tel:' + result.flat.ownerPhone">
                        <span aria-hidden="true">☎</span>{{ result.flat.ownerPhone }}
                      </a>
                    } @else if (result.flat.ownerPhone) {
                      <span class="shared-contact">Same contact</span>
                    }
                  </div>
                }
              </div>
              <div class="dashboard-vehicle-results">
                <span class="dashboard-section-label">{{ result.matchingVehicles.length ? 'MATCHING VEHICLES' : 'VEHICLES IN THIS FLAT' }}</span>
                <div class="dashboard-vehicle-list">
                  @for (vehicle of vehiclesToShow(result); track vehicle.id) {
                    <div class="dashboard-vehicle">
                      @if (vehicle.photoDataUrl) {
                        <img [src]="vehicle.photoDataUrl" [alt]="(vehicle.name || vehicle.type + ' vehicle') + ' photo'">
                      } @else {
                        <span class="dashboard-vehicle-type">{{ vehicle.type }}</span>
                      }
                      <div>
                        <strong>{{ vehicle.name || 'Vehicle name not added' }}</strong>
                        <code>{{ vehicle.vehicleNumber }}</code>
                        <span class="dashboard-vehicle-resident">Registered to {{ data.getResident(result.flat) || 'resident not added' }}</span>
                      </div>
                    </div>
                  }
                  @if (!result.flat.vehicles.length) { <span class="muted-chip">No vehicles registered</span> }
                </div>
              </div>
            </article>
          }
        </section>
      } @else if (auth.user()?.role === 'member') {
        @if (defaultMemberResult()[0]; as result) {
          <section class="member-dashboard-summary">
            <div class="section-heading">
              <div><p class="eyebrow">Your home</p><h2>{{ result.flat.flatNo }}</h2></div>
              <a class="button member-dashboard-link" routerLink="/my-home">
                Manage my home
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
            <div class="member-dashboard-details">
              <div><span>Resident</span><strong>{{ auth.user()?.displayName || auth.user()?.residentName }}</strong></div>
              <div><span>Resident type</span><strong>{{ memberType() }}</strong></div>
              <div><span>Location</span><strong>{{ getPhase(result.flat) }} · {{ getWing(result.flat) }}</strong></div>
              <div><span>Vehicles</span><strong>{{ result.flat.vehicles.length }} registered</strong></div>
            </div>
          </section>
        } @else {
          <div class="empty-state">
            <strong>Your flat details are unavailable</strong>
            <p>Please contact your society administrator.</p>
          </div>
        }
      } @else {
        <section class="welcome-card dashboard-search-help">
          <div class="search-help-icon" aria-hidden="true">⌕</div>
          <h2>Search the society directory</h2>
          <p>Enter at least 2 characters to find a resident, apartment, contact number, or vehicle.</p>
          <div class="search-examples">
            <span>Name <b>Amit Patil</b></span>
            <span>Flat <b>A-101</b></span>
            <span>Vehicle <b>MH12AB</b></span>
          </div>
        </section>
      }
    </main>
  `,
})
export class DashboardComponent {
  data = inject(DataService);
  readonly auth = inject(AuthService);
  query = '';
  results = signal<FlatSearchResult[]>([]);
  readonly defaultMemberResult = computed<FlatSearchResult[]>(() => {
    const user = this.auth.user();
    if (user?.role !== 'member' || !user.flatId) return [];

    const flat = this.data.visibleFlats().find((item) => item.id === user.flatId);
    return flat ? [{ flat, matchedBy: ['Your flat'], matchingVehicles: [] }] : [];
  });

  memberType(): string {
    const user = this.auth.user();
    return this.data.data().memberAccounts.find((account) =>
      account.username.toLowerCase() === user?.username.toLowerCase(),
    )?.residentType ?? 'Resident';
  }

  search(): void {
    const query = this.query.trim();
    if (query.length < 2) {
      this.results.set([]);
      return;
    }

    const phrase = query.toLocaleLowerCase().replace(/\s+/g, ' ');
    const compact = this.searchKey(query);
    const phoneDigits = query.replace(/\D/g, '');
    const isPhoneQuery = /^[\d\s()+.-]+$/.test(query) && phoneDigits.length >= 3;
    const results = this.data.visibleFlats().flatMap((flat) => {
      const matchedBy: string[] = [];
      const ownerName = flat.ownerName.toLocaleLowerCase();
      const tenantName = flat.tenantName.toLocaleLowerCase();
      const flatKey = this.searchKey(flat.flatNo);
      const ownerPhoneMatch = isPhoneQuery && this.phoneMatches(flat.ownerPhone, phoneDigits);
      const tenantPhoneMatch = isPhoneQuery && this.phoneMatches(flat.tenantPhone, phoneDigits);
      const matchingVehicles = compact
        ? flat.vehicles.filter((vehicle) =>
            this.searchKey(vehicle.vehicleNumber).includes(compact) ||
            Boolean(vehicle.name?.toLocaleLowerCase().includes(phrase)),
          )
        : [];

      if (ownerName.includes(phrase) || tenantName.includes(phrase)) matchedBy.push('Name');
      if (compact && flatKey.includes(compact)) matchedBy.push('Flat');
      if (ownerPhoneMatch || tenantPhoneMatch) matchedBy.push('Phone');
      if (matchingVehicles.length) matchedBy.push('Vehicle');

      return matchedBy.length ? [{ flat, matchedBy, matchingVehicles }] : [];
    });
    this.results.set(results);
  }

  clearSearch(): void {
    this.query = '';
    this.results.set([]);
  }

  private searchKey(value: string): string {
    return value.toLocaleUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  private phoneMatches(phone: string, queryDigits: string): boolean {
    const phoneDigits = phone.replace(/\D/g, '');
    return phoneDigits.includes(queryDigits) ||
      (queryDigits.length >= 10 && phoneDigits.endsWith(queryDigits.slice(-10)));
  }

  ownerCount(): number {
    return this.data.visibleFlats().filter((flat) => flat.isOwnerLiving).length;
  }

  tenantCount(): number {
    return this.data.visibleFlats().filter((flat) => !flat.isOwnerLiving).length;
  }

  vehicleCount(): number {
    return this.data.visibleFlats().reduce((count, flat) => count + flat.vehicles.length, 0);
  }

  getPhase(flat: Flat): string {
    return this.data.data().phases.find((phase) => phase.id === flat.phaseId)?.name ?? '';
  }

  getWing(flat: Flat): string {
    return this.data.data().wings.find((wing) => wing.id === flat.wingId)?.name ?? '';
  }

  residentColor(isOwnerLiving: boolean): string {
    const colors = this.data.data().residentColors;
    return isOwnerLiving ? colors.owner : colors.tenant;
  }

  initials(name: string): string {
    return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?';
  }

  samePhoneNumber(first: string, second: string): boolean {
    const firstDigits = first.replace(/\D/g, '');
    const secondDigits = second.replace(/\D/g, '');
    return Boolean(firstDigits && secondDigits && (
      firstDigits === secondDigits ||
      (firstDigits.length >= 10 && secondDigits.length >= 10 &&
        firstDigits.slice(-10) === secondDigits.slice(-10))
    ));
  }

  vehiclesToShow(result: FlatSearchResult): Vehicle[] {
    return result.matchingVehicles.length ? result.matchingVehicles : result.flat.vehicles;
  }
}
