import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../core/services/api.service';
import { LeadItem, PropertyItem, SiteVisitItem, SiteVisitStatus, TeamMember } from '../../core/models/crm.models';

@Component({
  selector: 'app-site-visits',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-navy-900">Site Visits</h2>
          <p class="text-sm text-slate-500">Coordinate property visits, assign agents & capture buyer feedback</p>
        </div>
        <button (click)="showModal.set(true)" class="px-4 py-2.5 rounded-lg navy-gradient text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
          <mat-icon class="!text-[18px]">add_location</mat-icon> Schedule Site Visit
        </button>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3">Customer</th>
              <th class="px-4 py-3">Property</th>
              <th class="px-4 py-3">Agent</th>
              <th class="px-4 py-3">Scheduled</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (v of items(); track v.id) {
              <tr>
                <td class="px-4 py-3">
                  <div class="font-semibold text-navy-900">{{ v.leadCustomerName }}</div>
                  <div class="text-xs text-slate-500">{{ v.leadPhone }}</div>
                </td>
                <td class="px-4 py-3">
                  <div class="font-medium">{{ v.propertyTitle }}</div>
                  <div class="text-xs text-slate-500">{{ v.propertyLocality }}</div>
                </td>
                <td class="px-4 py-3">{{ v.assignedAgentName }}</td>
                <td class="px-4 py-3">{{ v.scheduledAt | date:'dd MMM yyyy, h:mm a' }}</td>
                <td class="px-4 py-3">
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-navy-50 text-navy-800">
                    {{ statusLabel(v.status) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right">
                  @if (v.status === 0) {
                    <button (click)="completeVisit(v.id)" class="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">Complete & Feedback</button>
                  } @else if (v.customerFeedback) {
                    <span class="text-xs text-slate-500 italic">"{{ v.customerFeedback }}"</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      @if (showModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 class="text-lg font-bold text-navy-900 mb-4">Schedule Site Visit</h3>
            <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4 text-sm">
              <div>
                <label class="block text-xs font-semibold mb-1">Lead *</label>
                <select formControlName="leadId" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  @for (l of leads(); track l.id) {
                    <option [value]="l.id">{{ l.customerName }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Property *</label>
                <select formControlName="propertyId" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  @for (p of properties(); track p.id) {
                    <option [value]="p.id">{{ p.title }} ({{ p.locality }})</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Assign Agent</label>
                <select formControlName="assignedAgentId" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  @for (m of team(); track m.id) {
                    <option [value]="m.id">{{ m.fullName }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Date & Time *</label>
                <input type="datetime-local" formControlName="scheduledAt" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Agent Notes</label>
                <textarea formControlName="agentNotes" rows="2" class="w-full px-3 py-2 rounded-lg border border-slate-300"></textarea>
              </div>
              <div class="flex justify-end gap-3">
                <button type="button" (click)="showModal.set(false)" class="px-4 py-2 rounded-lg border border-slate-300">Cancel</button>
                <button type="submit" [disabled]="form.invalid" class="px-5 py-2 rounded-lg navy-gradient text-white font-semibold cursor-pointer">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class SiteVisitsComponent implements OnInit {
  items = signal<SiteVisitItem[]>([]);
  leads = signal<LeadItem[]>([]);
  properties = signal<PropertyItem[]>([]);
  team = signal<TeamMember[]>([]);
  showModal = signal(false);
  form;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {
    this.form = this.fb.group({
      leadId: ['', Validators.required],
      propertyId: ['', Validators.required],
      assignedAgentId: [null as string | null],
      scheduledAt: ['', Validators.required],
      agentNotes: ['']
    });
  }

  ngOnInit() {
    this.load();
    this.api.getLeads({ pageSize: 100 }).subscribe(r => { if (r.success) this.leads.set(r.data.items); });
    this.api.getProperties({ pageSize: 100 }).subscribe(r => { if (r.success) this.properties.set(r.data.items); });
    this.api.getTeam().subscribe(r => { if (r.success) this.team.set(r.data); });
  }

  load() {
    this.api.getSiteVisits().subscribe(r => { if (r.success) this.items.set(r.data); });
  }

  save() {
    if (this.form.invalid) return;
    this.api.createSiteVisit(this.form.value).subscribe(() => {
      this.showModal.set(false);
      this.snack.open('Site visit scheduled', 'OK', { duration: 2500 });
      this.load();
    });
  }

  completeVisit(id: string) {
    const customerFeedback = prompt('Customer feedback after visit:') || 'Interested';
    this.api.updateSiteVisitStatus(id, { status: SiteVisitStatus.Completed, customerFeedback, rating: 5 }).subscribe(() => {
      this.snack.open('Visit updated', 'OK', { duration: 2000 });
      this.load();
    });
  }

  statusLabel(s: SiteVisitStatus) { return SiteVisitStatus[s]; }
}
