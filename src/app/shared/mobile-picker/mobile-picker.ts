import { Component, ElementRef, EventEmitter, HostListener, inject, Input, Output, ViewChild } from '@angular/core';

const SEARCHABLE_OPTION_THRESHOLD = 8;

export type MobilePickerValue = string | number;

export interface MobilePickerOption {
  value: MobilePickerValue;
  label: string;
}

@Component({
  selector: 'app-mobile-picker',
  standalone: true,
  template: `
    <div class="mobile-picker">
      <button
        #trigger
        type="button"
        class="mobile-picker-trigger"
        [attr.aria-label]="ariaLabel + ': ' + selectedLabel"
        [attr.aria-expanded]="isOpen"
        [disabled]="options.length === 0"
        (click)="toggle()">
        <span>{{ selectedLabel }}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      @if (isOpen) {
        <div class="mobile-picker-menu" role="group" [attr.aria-label]="ariaLabel + ' options'">
          @if (isSearchable) {
            <div class="mobile-picker-search-wrap">
              <input
                #searchInput
                class="mobile-picker-search"
                type="search"
                [attr.aria-label]="'Search ' + ariaLabel"
                [placeholder]="'Search ' + ariaLabel.toLowerCase()"
                [value]="searchTerm"
                autocomplete="off"
                (input)="updateSearch($event)">
            </div>
          }
          @if (filteredOptions.length) {
            @for (option of filteredOptions; track option.value) {
              <button
                type="button"
                class="mobile-picker-option"
                [class.selected]="isSelected(option)"
                [attr.aria-pressed]="isSelected(option)"
                (click)="select(option)">
                {{ option.label }}
              </button>
            }
          } @else {
            <p class="mobile-picker-empty">No matching options.</p>
          }
        </div>
      }
    </div>
  `,
})
export class MobilePickerComponent {
  private readonly host = inject(ElementRef<HTMLElement>);

  @Input({ required: true }) ariaLabel = '';
  @Input({ required: true }) options: readonly MobilePickerOption[] = [];
  @Input({ required: true }) value: MobilePickerValue = '';
  @Output() readonly valueChange = new EventEmitter<MobilePickerValue>();
  @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>;
  private searchInputElement?: ElementRef<HTMLInputElement>;

  isOpen = false;
  searchTerm = '';

  @ViewChild('searchInput')
  set searchInput(element: ElementRef<HTMLInputElement> | undefined) {
    this.searchInputElement = element;
    if (element && this.isOpen) element.nativeElement.focus({ preventScroll: true });
  }

  get isSearchable(): boolean {
    return this.options.length >= SEARCHABLE_OPTION_THRESHOLD;
  }

  get selectedLabel(): string {
    return this.options.find((option) => this.isSelected(option))?.label ?? 'Choose';
  }

  get filteredOptions(): readonly MobilePickerOption[] {
    const query = this.searchTerm.trim().toLocaleLowerCase();
    if (!query) return this.options;
    return this.options.filter((option) =>
      `${option.label} ${option.value}`.toLocaleLowerCase().includes(query),
    );
  }

  isSelected(option: MobilePickerOption): boolean {
    return String(option.value) === String(this.value);
  }

  toggle(): void {
    this.isOpen = !this.isOpen;
    this.searchTerm = '';
  }

  select(option: MobilePickerOption): void {
    this.valueChange.emit(option.value);
    this.isOpen = false;
    this.searchTerm = '';
    this.trigger?.nativeElement.focus();
  }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.isOpen = false;
      this.searchTerm = '';
    }
  }

  @HostListener('keydown.escape', ['$event'])
  closeOnEscape(event: Event): void {
    if (!this.isOpen) return;
    event.preventDefault();
    this.isOpen = false;
    this.searchTerm = '';
    this.trigger?.nativeElement.focus();
  }

  updateSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.searchTerm = event.target.value;
  }
}
