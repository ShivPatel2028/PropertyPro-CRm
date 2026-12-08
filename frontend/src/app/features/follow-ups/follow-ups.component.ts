import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../core/services/api.service';
import { FollowUpItem, FollowUpStatus, FollowUpType, LeadItem } from '../../core/models/crm.models';

@Component({
  selector: 'app-follow-ups',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-navy-900">Follow-up Reminders</h2>
          <p class="text-sm text-slate-500">Schedule calls, WhatsApp messages & meetings with customers</p>
        </div>
        <button (click)="showModal.set(true)" class="px-4 py-2.5 rounded-lg navy-gradient text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
          <mat-icon class="!text-[18px]">add_alarm</mat-icon> Schedule Follow-up
        </button>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
            <tr>
              <th class="px-4 py-3">Lead</th>
              <th class="px-4 py-3">Type</th>
              <th class="px-4 py-3">Scheduled</th>
              <th class="px-4 py-3">Notes</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (f of items(); track f.id) {
              <tr>
                <td class="px-4 py-3">
                  <div class="font-semibold text-navy-900">{{ f.leadCustomerName }}</div>
                  <div class="text-xs text-slate-500">{{ f.leadPhone }}</div>
                </td>
                <td class="px-4 py-3">{{ typeLabel(f.type) }}</td>
                <td class="px-4 py-3">{{ f.scheduledAt | date:'dd MMM yyyy, h:mm a' }}</td>
                <td class="px-4 py-3 text-slate-600 max-w-xs">{{ f.notes }}</td>
                <td class="px-4 py-3">
                  <span [class]="'px-2.5 py-0.5 rounded-full text-xs font-semibold ' + (f.status === 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')">
                    {{ statusLabel(f.status) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right">
                  @if (f.status === 0) {
                    <button (click)="markDone(f.id)" class="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">Mark Done</button>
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
            <h3 class="text-lg font-bold text-navy-900 mb-4">Schedule Follow-up</h3>
            <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4 text-sm">
              <div>
                <label class="block text-xs font-semibold mb-1">Lead *</label>
                <select formControlName="leadId" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  @for (l of leads(); track l.id) {
                    <option [value]="l.id">{{ l.customerName }} ({{ l.phone }})</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Channel</label>
                <select formControlName="type" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                  <option [ngValue]="0">Call</option>
                  <option [ngValue]="1">WhatsApp</option>
                  <option [ngValue]="2">Email</option>
                  <option [ngValue]="3">Meeting</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Date & Time *</label>
                <input type="datetime-local" formControlName="scheduledAt" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1">Notes *</label>
                <textarea formControlName="notes" rows="3" class="w-full px-3 py-2 rounded-lg border border-slate-300"></textarea>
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
export class FollowUpsComponent implements OnInit {
  items = signal<FollowUpItem[]>([]);
  leads = signal<LeadItem[]>([]);
  showModal = signal(false);
  form;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {
    this.form = this.fb.group({
      leadId: ['', Validators.required],
      type: [FollowUpType.Call],
      scheduledAt: ['', Validators.required],
      notes: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.load();
    this.api.getLeads({ pageSize: 100 }).subscribe(r => { if (r.success) this.leads.set(r.data.items); });
  }

  load() {
    this.api.getFollowUps().subscribe(r => { if (r.success) this.items.set(r.data); });
  }

  save() {
    if (this.form.invalid) return;
    this.api.createFollowUp(this.form.value).subscribe(() => {
      this.showModal.set(false);
      this.snack.open('Follow-up scheduled', 'OK', { duration: 2500 });
      this.load();
    });
  }

  markDone(id: string) {
    const outcome = prompt('Call/Follow-up outcome (optional):') || 'Completed';
    this.api.updateFollowUpStatus(id, FollowUpStatus.Completed, outcome).subscribe(() => {
      this.snack.open('Marked completed', 'OK', { duration: 2000 });
      this.load();
    });
  }

  typeLabel(t: FollowUpType) { return FollowUpType[t]; }
  statusLabel(s: FollowUpStatus) { return FollowUpStatus[s]; }
}
