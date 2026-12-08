import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { TeamMember, UserRole } from '../../core/models/crm.models';

@Component({
  selector: 'app-team',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-navy-900">Team & Agents</h2>
          <p class="text-sm text-slate-500">Manage sales agents, roles & track individual performance</p>
        </div>
        @if (auth.isCompanyAdmin()) {
          <button (click)="showModal.set(true)" class="px-4 py-2.5 rounded-lg navy-gradient text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
            <mat-icon class="!text-[18px]">person_add</mat-icon> Add Team Member
          </button>
        }
      </div>

      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        @for (m of members(); track m.id) {
          <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div class="flex items-start justify-between">
              <div>
                <h3 class="font-bold text-navy-900">{{ m.fullName }}</h3>
                <p class="text-xs text-slate-500">{{ m.email }}</p>
                <p class="text-xs text-slate-500">{{ m.phone }}</p>
              </div>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-navy-50 text-navy-800">
                {{ roleLabel(m.role) }}
              </span>
            </div>
            <div class="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-slate-100 text-center">
              <div>
                <div class="text-lg font-bold text-navy-900">{{ m.assignedLeadsCount }}</div>
                <div class="text-[11px] text-slate-500">Leads</div>
              </div>
              <div>
                <div class="text-lg font-bold text-emerald-700">{{ m.convertedLeadsCount }}</div>
                <div class="text-[11px] text-slate-500">Converted</div>
              </div>
              <div>
                <div class="text-lg font-bold text-navy-700">{{ m.scheduledSiteVisitsCount }}</div>
                <div class="text-[11px] text-slate-500">Visits</div>
              </div>
            </div>
          </div>
        }
      </div>

      @if (showModal()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 class="text-lg font-bold text-navy-900 mb-4">Add Team Member</h3>
            <form [formGroup]="form" (ngSubmit)="save()" class="space-y-4 text-sm">
              <input formControlName="fullName" placeholder="Full Name" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              <input type="email" formControlName="email" placeholder="Email Address" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              <input formControlName="phone" placeholder="Mobile Number" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              <input type="password" formControlName="password" placeholder="Temporary Password" class="w-full px-3 py-2 rounded-lg border border-slate-300" />
              <select formControlName="role" class="w-full px-3 py-2 rounded-lg border border-slate-300">
                <option [ngValue]="2">Sales Agent</option>
                <option [ngValue]="1">Company Admin</option>
              </select>
              <div class="flex justify-end gap-3">
                <button type="button" (click)="showModal.set(false)" class="px-4 py-2 rounded-lg border border-slate-300">Cancel</button>
                <button type="submit" [disabled]="form.invalid" class="px-5 py-2 rounded-lg navy-gradient text-white font-semibold cursor-pointer">Add Member</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class TeamComponent implements OnInit {
  members = signal<TeamMember[]>([]);
  showModal = signal(false);
  form;

  constructor(private api: ApiService, public auth: AuthService, private fb: FormBuilder, private snack: MatSnackBar) {
    this.form = this.fb.group({
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(6)]],
      role: [UserRole.Agent]
    });
  }

  ngOnInit() { this.load(); }

  load() {
    this.api.getTeam().subscribe(r => { if (r.success) this.members.set(r.data); });
  }

  save() {
    if (this.form.invalid) return;
    this.api.createTeamMember(this.form.value).subscribe({
      next: () => {
        this.showModal.set(false);
        this.snack.open('Team member added!', 'OK', { duration: 2500 });
        this.load();
      },
      error: err => this.snack.open(err?.error?.message || 'Error adding member', 'Close', { duration: 3500 })
    });
  }

  roleLabel(r: UserRole) { return r === UserRole.CompanyAdmin ? 'Admin' : 'Agent'; }
}
