import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../core/services/api.service';
import { LeadItem, LeadSource, LeadStatus, LeadTemperature, TeamMember } from '../../core/models/crm.models';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-leads',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatIconModule, MatSnackBarModule, InrCurrencyPipe],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-navy-900">Leads & Sales Pipeline</h2>
          <p class="text-sm text-slate-500">Track Hot, Warm & Cold leads through conversion</p>
        </div>
        <button (click)="openForm()" class="px-4 py-2.5 rounded-lg navy-gradient text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
          <mat-icon class="!text-[18px]">person_add</mat-icon> Add Lead
        </button>
      </div>

      <!-- Filters -->
      <div class="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3">
        <input [(ngModel)]="search" (keyup.enter)="load()" placeholder="Search name, phone, email..." class="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
        <select [(ngModel)]="tempFilter" (change)="load()" class="px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="">All Temperatures</option>
          <option [value]="0">Hot</option>
          <option [value]="1">Warm</option>
          <option [value]="2">Cold</option>
        </select>
        <select [(ngModel)]="statusFilter" (change)="load()" class="px-3 py-2 rounded-lg border border-slate-300 text-sm">
          <option value="">All Stages</option>
          <option [value]="0">New</option>
          <option [value]="1">Contacted</option>
          <option [value]="2">Site Visit Scheduled</option>
          <option [value]="3">Negotiation</option>
          <option [value]="4">Converted</option>
          <option [value]="5">Lost</option>
        </select>
        <button (click)="load()" class="px-4 py-2 rounded-lg bg-navy-800 text-white text-sm font-medium cursor-pointer">Filter</button>
      </div>

      <!-- Table -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3">Customer</th>
              <th class="px-4 py-3">Budget</th>
              <th class="px-4 py-3">Temperature</th>
              <th class="px-4 py-3">Stage</th>
              <th class="px-4 py-3">Assigned Agent</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (l of items(); track l.id) {
              <tr class="hover:bg-slate-50">
                <td class="px-4 py-3">
                  <div class="font-semibold text-navy-900">{{ l.customerName }}</div>
                  <div class="text-xs text-slate-500">{{ l.phone }} {{ l.email ? '• ' + l.email : '' }}</div>
                </td>
                <td class="px-4 py-3 font-medium">{{ (l.budgetMax || l.dealValue || 0) | inr }}</td>
                <td class="px-4 py-3">
                  <span [class]="'px-2.5 py-0.5 rounded-full text-xs font-semibold ' + tempClass(l.temperature)">
                    {{ tempLabel(l.temperature) }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-medium bg-navy-50 text-navy-800">
                    {{ statusLabel(l.status) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-slate-600">{{ l.assignedToName || 'Unassigned' }}</td>
                <td class="px-4 py-3 text-right space-x-3">
                  <button (click)="openNotes(l)" class="text-navy-700 hover:underline text-xs font-semibold cursor-pointer">Notes</button>
                  <button (click)="edit(l)" class="text-slate-700 hover:text-navy-800 text-xs font-semibold cursor-pointer">Edit</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Lead Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 class="text-lg font-bold text-navy-900 mb-4">{{ editingId() ? 'Update Lead' : 'Add New Lead' }}</h3>
            <form [formGroup]="form" (ngSubmit)="save()" class="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label class="block text-xs font-semibold mb-1">Customer Name *</label>
                <input formControlName="customerName" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Phone *</label>
                <input formControlName="phone" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Email</label>
                <input formControlName="email" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Max Budget (INR)</label>
                <input type="number" formControlName="budgetMax" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Temperature</label>
                <select formControlName="temperature" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  <option [ngValue]="0">Hot</option>
                  <option [ngValue]="1">Warm</option>
                  <option [ngValue]="2">Cold</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Pipeline Stage</label>
                <select formControlName="status" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  <option [ngValue]="0">New</option>
                  <option [ngValue]="1">Contacted</option>
                  <option [ngValue]="2">Site Visit Scheduled</option>
                  <option [ngValue]="3">Negotiation</option>
                  <option [ngValue]="4">Converted</option>
                  <option [ngValue]="5">Lost</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Assign Agent</label>
                <select formControlName="assignedToUserId" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  <option [ngValue]="null">Auto / Self</option>
                  @for (m of team(); track m.id) {
                    <option [ngValue]="m.id">{{ m.fullName }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Expected Deal Value</label>
                <input type="number" formControlName="dealValue" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div class="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button type="button" (click)="showModal.set(false)" class="px-4 py-2 rounded-lg border border-slate-300">Cancel</button>
                <button type="submit" [disabled]="form.invalid" class="px-5 py-2 rounded-lg navy-gradient text-white font-semibold cursor-pointer">Save Lead</button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Notes Modal -->
      @if (notesLead(); as nl) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-lg w-full p-6">
            <div class="flex justify-between items-center mb-4">
              <h3 class="font-bold text-navy-900">Notes — {{ nl.customerName }}</h3>
              <button (click)="notesLead.set(null)" class="text-slate-400 cursor-pointer"><mat-icon>close</mat-icon></button>
            </div>
            <div class="space-y-2 max-h-60 overflow-y-auto mb-4">
              @for (n of notes(); track n.id) {
                <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div class="font-semibold text-navy-800">{{ n.createdByName }} • {{ n.createdAt | date:'short' }}</div>
                  <p class="mt-1 text-slate-700">{{ n.content }}</p>
                </div>
              }
            </div>
            <div class="flex gap-2">
              <input [(ngModel)]="newNote" placeholder="Add follow-up note..." class="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              <button (click)="addNote()" class="px-4 py-2 rounded-lg navy-gradient text-white text-sm font-semibold cursor-pointer">Add</button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class LeadsComponent implements OnInit {
  items = signal<LeadItem[]>([]);
  team = signal<TeamMember[]>([]);
  showModal = signal(false);
  editingId = signal<string | null>(null);
  notesLead = signal<LeadItem | null>(null);
  notes = signal<any[]>([]);
  newNote = '';
  search = '';
  tempFilter = '';
  statusFilter = '';
  form;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {
    this.form = this.fb.group({
      customerName: ['', Validators.required],
      phone: ['', Validators.required],
      email: [''],
      budgetMax: [null as number | null],
      source: [LeadSource.Website],
      temperature: [LeadTemperature.Warm],
      status: [LeadStatus.New],
      assignedToUserId: [null as string | null],
      dealValue: [null as number | null]
    });
  }

  ngOnInit() {
    this.load();
    this.api.getTeam().subscribe(r => { if (r.success) this.team.set(r.data); });
  }

  load() {
    this.api.getLeads({ search: this.search, temperature: this.tempFilter, status: this.statusFilter, pageSize: 50 }).subscribe(r => {
      if (r.success) this.items.set(r.data.items);
    });
  }

  openForm() {
    this.editingId.set(null);
    this.form.reset({ source: 0, temperature: 1, status: 0 });
    this.showModal.set(true);
  }

  edit(l: LeadItem) {
    this.editingId.set(l.id);
    this.form.patchValue(l);
    this.showModal.set(true);
  }

  save() {
    if (this.form.invalid) return;
    const id = this.editingId();
    const req$ = id ? this.api.updateLead(id, this.form.value) : this.api.createLead(this.form.value);
    req$.subscribe({
      next: () => {
        this.showModal.set(false);
        this.snack.open('Lead saved!', 'OK', { duration: 2500 });
        this.load();
      },
      error: err => this.snack.open(err?.error?.message || 'Error saving lead', 'Close', { duration: 3500 })
    });
  }

  openNotes(l: LeadItem) {
    this.notesLead.set(l);
    this.api.getLeadNotes(l.id).subscribe(r => { if (r.success) this.notes.set(r.data); });
  }

  addNote() {
    const l = this.notesLead();
    if (!l || !this.newNote.trim()) return;
    this.api.addLeadNote(l.id, this.newNote).subscribe(() => {
      this.newNote = '';
      this.openNotes(l);
    });
  }

  tempLabel(t: LeadTemperature) { return LeadTemperature[t]; }
  statusLabel(s: LeadStatus) { return LeadStatus[s]; }
  tempClass(t: LeadTemperature) {
    if (t === LeadTemperature.Hot) return 'bg-red-100 text-red-700';
    if (t === LeadTemperature.Warm) return 'bg-amber-100 text-amber-700';
    return 'bg-sky-100 text-sky-700';
  }
}
