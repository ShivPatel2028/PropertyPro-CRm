import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-super-admin',
  standalone: true,
  imports: [CommonModule, MatSnackBarModule],
  template: `
    <div class="space-y-6">
      <div>
        <h2 class="text-2xl font-bold text-navy-900">Super Admin Panel</h2>
        <p class="text-sm text-slate-500">Monitor registered real estate companies, subscriptions & platform revenue</p>
      </div>

      @if (analytics(); as a) {
        <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs text-slate-500">Registered Companies</div>
            <div class="mt-2 text-2xl font-bold text-navy-900">{{ a.totalTenants }}</div>
            <div class="text-xs text-emerald-600 mt-1">{{ a.activeTenants }} active • {{ a.trialTenants }} trial</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs text-slate-500">Platform Revenue</div>
            <div class="mt-2 text-2xl font-bold text-emerald-700">₹{{ a.totalRevenueInr | number:'1.0-0' }}</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs text-slate-500">Total Users</div>
            <div class="mt-2 text-2xl font-bold text-navy-900">{{ a.totalUsersAcrossPlatform }}</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs text-slate-500">Total Properties / Leads</div>
            <div class="mt-2 text-2xl font-bold text-navy-900">{{ a.totalPropertiesAcrossPlatform }} / {{ a.totalLeadsAcrossPlatform }}</div>
          </div>
        </div>
      }

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div class="px-5 py-4 border-b border-slate-200 font-bold text-navy-900">Registered Tenants</div>
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th class="px-4 py-3">Company</th>
              <th class="px-4 py-3">Plan</th>
              <th class="px-4 py-3">Usage (Users/Props/Leads)</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (t of tenants(); track t.id) {
              <tr>
                <td class="px-4 py-3">
                  <div class="font-semibold text-navy-900">{{ t.companyName }}</div>
                  <div class="text-xs text-slate-500">{{ t.email }} • {{ t.city || 'India' }}</div>
                </td>
                <td class="px-4 py-3">{{ t.planName }}</td>
                <td class="px-4 py-3">{{ t.usersCount }} / {{ t.propertiesCount }} / {{ t.leadsCount }}</td>
                <td class="px-4 py-3">
                  <span [class]="'px-2.5 py-0.5 rounded-full text-xs font-semibold ' + (t.status === 2 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700')">
                    {{ t.status === 2 ? 'Suspended' : t.status === 0 ? 'Trial' : 'Active' }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right">
                  @if (t.status !== 2) {
                    <button (click)="setStatus(t.id, 2)" class="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer">Suspend</button>
                  } @else {
                    <button (click)="setStatus(t.id, 1)" class="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">Activate</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class SuperAdminComponent implements OnInit {
  analytics = signal<any>(null);
  tenants = signal<any[]>([]);

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit() { this.load(); }

  load() {
    this.api.getSuperAdminAnalytics().subscribe(r => { if (r.success) this.analytics.set(r.data); });
    this.api.getSuperAdminTenants().subscribe(r => { if (r.success) this.tenants.set(r.data); });
  }

  setStatus(id: string, status: number) {
    this.api.updateTenantStatus(id, status).subscribe(() => {
      this.snack.open('Tenant status updated', 'OK', { duration: 2500 });
      this.load();
    });
  }
}
