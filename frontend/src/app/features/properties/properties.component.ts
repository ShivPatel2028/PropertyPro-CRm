import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../core/services/api.service';
import { PropertyItem, PropertyListingType, PropertyStatus, PropertyType } from '../../core/models/crm.models';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-properties',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatIconModule, MatSnackBarModule, InrCurrencyPipe],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-navy-900">Properties</h2>
          <p class="text-sm text-slate-500">Manage residential & commercial inventory with photos</p>
        </div>
        <button (click)="openForm()" class="px-4 py-2.5 rounded-lg navy-gradient text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
          <mat-icon class="!text-[18px]">add</mat-icon> Add Property
        </button>
      </div>

      <!-- Filters -->
      <div class="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3">
        <input [(ngModel)]="search" (keyup.enter)="load()" placeholder="Search title, city, locality..." class="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
        <select [(ngModel)]="statusFilter" (change)="load()" class="px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="">All Statuses</option>
          <option [value]="0">Available</option>
          <option [value]="1">Reserved</option>
          <option [value]="2">Sold</option>
          <option [value]="3">Rented</option>
        </select>
        <button (click)="load()" class="px-4 py-2 rounded-lg bg-navy-800 text-white text-sm font-medium cursor-pointer">Filter</button>
      </div>

      <!-- Grid -->
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        @for (p of items(); track p.id) {
          <div class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between">
            <div>
              <div class="h-44 bg-slate-100 relative overflow-hidden">
                @if (p.images.length > 0) {
                  <img [src]="fileBase + p.images[0].imageUrl" class="w-full h-full object-cover" alt="Property" />
                } @else {
                  <div class="w-full h-full flex items-center justify-center text-slate-400">
                    <mat-icon class="!text-4xl">apartment</mat-icon>
                  </div>
                }
                <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-navy-900/85 text-white">
                  {{ listingLabel(p.listingType) }}
                </span>
                <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-white text-navy-900 shadow">
                  {{ statusLabel(p.status) }}
                </span>
              </div>
              <div class="p-4">
                <div class="text-lg font-bold text-navy-900">{{ p.price | inr }}</div>
                <h3 class="font-semibold text-slate-900 mt-1 line-clamp-1">{{ p.title }}</h3>
                <p class="text-xs text-slate-500 mt-0.5">{{ p.locality }}, {{ p.city }} • {{ p.areaSqFt }} sq.ft</p>
                <p class="text-xs text-slate-600 mt-2 line-clamp-2">{{ p.description }}</p>
              </div>
            </div>
            <div class="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
              <label class="text-navy-700 font-semibold cursor-pointer hover:underline">
                + Upload Photos
                <input type="file" multiple accept="image/*" class="hidden" (change)="uploadPhotos(p.id, $event)" />
              </label>
              <div class="flex gap-3">
                <button (click)="edit(p)" class="text-slate-700 hover:text-navy-800 font-medium cursor-pointer">Edit</button>
                <button (click)="remove(p.id)" class="text-red-600 hover:underline font-medium cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div class="flex justify-between items-center mb-4">
              <h3 class="text-lg font-bold text-navy-900">{{ editingId() ? 'Edit Property' : 'Add Property' }}</h3>
              <button (click)="showModal.set(false)" class="text-slate-400 hover:text-slate-700 cursor-pointer"><mat-icon>close</mat-icon></button>
            </div>
            <form [formGroup]="form" (ngSubmit)="save()" class="grid sm:grid-cols-2 gap-4 text-sm">
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold mb-1">Property Title *</label>
                <input formControlName="title" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Type</label>
                <select formControlName="propertyType" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  <option [ngValue]="0">Apartment</option>
                  <option [ngValue]="1">Villa</option>
                  <option [ngValue]="2">Plot</option>
                  <option [ngValue]="3">Commercial</option>
                  <option [ngValue]="4">Penthouse</option>
                  <option [ngValue]="5">Builder Floor</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Listing Type</label>
                <select formControlName="listingType" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  <option [ngValue]="0">Sale</option>
                  <option [ngValue]="1">Rent</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Price (INR) *</label>
                <input type="number" formControlName="price" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Area (Sq.Ft) *</label>
                <input type="number" formControlName="areaSqFt" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">City *</label>
                <input formControlName="city" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Locality *</label>
                <input formControlName="locality" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Status</label>
                <select formControlName="status" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  <option [ngValue]="0">Available</option>
                  <option [ngValue]="1">Reserved</option>
                  <option [ngValue]="2">Sold</option>
                  <option [ngValue]="3">Rented</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">RERA ID</label>
                <input formControlName="reraId" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold mb-1">Full Address *</label>
                <input formControlName="fullAddress" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold mb-1">Description *</label>
                <textarea formControlName="description" rows="3" class="w-full px-3 py-2 rounded-lg border border-slate-300"></textarea>
              </div>
              <div class="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button type="button" (click)="showModal.set(false)" class="px-4 py-2 rounded-lg border border-slate-300">Cancel</button>
                <button type="submit" [disabled]="form.invalid" class="px-5 py-2 rounded-lg navy-gradient text-white font-semibold cursor-pointer">Save Property</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class PropertiesComponent implements OnInit {
  fileBase = environment.fileBaseUrl;
  items = signal<PropertyItem[]>([]);
  showModal = signal(false);
  editingId = signal<string | null>(null);
  search = '';
  statusFilter = '';
  form;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {
    this.form = this.fb.group({
      title: ['', Validators.required],
      description: ['', Validators.required],
      propertyType: [PropertyType.Apartment],
      listingType: [PropertyListingType.Sale],
      status: [PropertyStatus.Available],
      price: [0, Validators.required],
      areaSqFt: [0, Validators.required],
      reraId: [''],
      city: ['', Validators.required],
      locality: ['', Validators.required],
      fullAddress: ['', Validators.required]
    });
  }

  ngOnInit() { this.load(); }

  load() {
    this.api.getProperties({ search: this.search, status: this.statusFilter, pageSize: 50 }).subscribe(res => {
      if (res.success) this.items.set(res.data.items);
    });
  }

  openForm() {
    this.editingId.set(null);
    this.form.reset({ propertyType: 0, listingType: 0, status: 0, price: 0, areaSqFt: 0 });
    this.showModal.set(true);
  }

  edit(p: PropertyItem) {
    this.editingId.set(p.id);
    this.form.patchValue(p);
    this.showModal.set(true);
  }

  save() {
    if (this.form.invalid) return;
    const id = this.editingId();
    const req$ = id ? this.api.updateProperty(id, this.form.value) : this.api.createProperty(this.form.value);
    req$.subscribe({
      next: () => {
        this.showModal.set(false);
        this.snack.open('Property saved!', 'OK', { duration: 2500 });
        this.load();
      },
      error: err => this.snack.open(err?.error?.message || 'Error saving property', 'Close', { duration: 3500 })
    });
  }

  remove(id: string) {
    if (!confirm('Delete this property?')) return;
    this.api.deleteProperty(id).subscribe(() => {
      this.snack.open('Property deleted', 'OK', { duration: 2500 });
      this.load();
    });
  }

  uploadPhotos(id: string, event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.api.uploadPropertyImages(id, Array.from(input.files)).subscribe(() => {
      this.snack.open('Photos uploaded!', 'OK', { duration: 2500 });
      this.load();
    });
  }

  listingLabel(t: PropertyListingType) { return t === PropertyListingType.Sale ? 'For Sale' : 'For Rent'; }
  statusLabel(s: PropertyStatus) { return PropertyStatus[s] || 'Available'; }
}
