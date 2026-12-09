import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-super-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, MatSnackBarModule, MatIconModule, InrCurrencyPipe],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-navy-900">Platform Head Office</h2>
          <p class="text-sm text-slate-500">Every company that registers from your link appears here. You can inspect their team, properties, and leads.</p>
        </div>
        <button (click)="copyInviteLink()" class="px-4 py-2 rounded-lg navy-gradient text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
          <mat-icon class="!text-[18px]">link</mat-icon> Copy company registration link
        </button>
      </div>

      @if (analytics(); as a) {
        <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs text-slate-500">Registered Companies</div>
            <div class="mt-2 text-2xl font-bold text-navy-900">{{ a.totalTenants }}</div>
            <div class="text-xs text-emerald-600 mt-1">{{ a.activeTenants }} active • {{ a.trialTenants }} trial • {{ a.suspendedTenants }} suspended</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs text-slate-500">Platform Revenue</div>
            <div class="mt-2 text-2xl font-bold text-emerald-700">{{ a.totalRevenueInr | inr }}</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs text-slate-500">Users across companies</div>
            <div class="mt-2 text-2xl font-bold text-navy-900">{{ a.totalUsersAcrossPlatform }}</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs text-slate-500">Properties / Leads</div>
            <div class="mt-2 text-2xl font-bold text-navy-900">{{ a.totalPropertiesAcrossPlatform }} / {{ a.totalLeadsAcrossPlatform }}</div>
          </div>
        </div>
      }

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-200 flex flex-wrap gap-3 items-center justify-between">
          <div class="font-bold text-navy-900">Registered companies</div>
          <input [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Search company, email, city..." class="px-3 py-2 rounded-lg border border-slate-300 text-sm w-full sm:w-72" />
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th class="px-4 py-3">Company</th>
                <th class="px-4 py-3">Registered</th>
                <th class="px-4 py-3">Plan</th>
                <th class="px-4 py-3">Users / Props / Leads</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (t of filteredTenants(); track t.id) {
                <tr class="hover:bg-slate-50">
                  <td class="px-4 py-3">
                    <div class="font-semibold text-navy-900">{{ t.companyName }}</div>
                    <div class="text-xs text-slate-500">{{ t.email }} • {{ t.phone || '—' }} • {{ t.city || 'India' }}</div>
                  </td>
                  <td class="px-4 py-3 text-slate-600">{{ t.createdAt | date:'mediumDate' }}</td>
                  <td class="px-4 py-3">{{ t.planName }}</td>
                  <td class="px-4 py-3">{{ t.usersCount }} / {{ t.propertiesCount }} / {{ t.leadsCount }}</td>
                  <td class="px-4 py-3">
                    <span [class]="'px-2.5 py-0.5 rounded-full text-xs font-semibold ' + statusClass(t.status)">
                      {{ statusLabel(t.status) }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap">
                    <button (click)="openCompany(t.id)" class="px-3 py-1 rounded-lg bg-navy-800 text-white text-xs font-semibold cursor-pointer mr-2">View all data</button>
                    @if (t.status !== 2) {
                      <button (click)="setStatus(t.id, 2)" class="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer">Suspend</button>
                    } @else {
                      <button (click)="setStatus(t.id, 1)" class="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">Activate</button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-4 py-10 text-center text-slate-500">No companies yet. Share the registration link so a company can sign up and start adding leads and properties.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    @if (detail(); as d) {
      <div class="fixed inset-0 z-50 flex">
        <div class="flex-1 bg-black/40" (click)="detail.set(null)"></div>
        <div class="w-full max-w-4xl bg-white h-full overflow-y-auto shadow-2xl">
          <div class="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4">
            <div>
              <h3 class="text-xl font-bold text-navy-900">{{ d.companyName }}</h3>
              <p class="text-xs text-slate-500 mt-1">{{ d.email }} • {{ d.phone }} • {{ d.city || '—' }} {{ d.state ? ', ' + d.state : '' }}</p>
              <p class="text-xs text-slate-500">RERA: {{ d.reraNumber || '—' }} • Plan: {{ d.planName }} • {{ statusLabel(d.status) }}</p>
            </div>
            <button (click)="detail.set(null)" class="text-slate-500 cursor-pointer"><mat-icon>close</mat-icon></button>
          </div>

          <div class="px-6 pt-4 flex gap-2 flex-wrap">
            @for (tab of tabs; track tab.id) {
              <button (click)="activeTab.set(tab.id)" [class]="'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ' + (activeTab() === tab.id ? 'navy-gradient text-white' : 'bg-slate-100 text-slate-700')">
                {{ tab.label }}
              </button>
            }
          </div>

          <div class="p-6 space-y-4">
            @if (activeTab() === 'team') {
              <table class="w-full text-sm">
                <thead class="text-xs uppercase text-slate-500"><tr><th class="text-left py-2">Name</th><th class="text-left">Email</th><th class="text-left">Role</th><th class="text-left">Leads</th></tr></thead>
                <tbody>
                  @for (m of d.team; track m.id) {
                    <tr class="border-t border-slate-100">
                      <td class="py-2 font-medium">{{ m.fullName }}</td>
                      <td>{{ m.email }}</td>
                      <td>{{ m.role === 1 ? 'Company Admin' : 'Agent' }}</td>
                      <td>{{ m.assignedLeadsCount }} ({{ m.convertedLeadsCount }} converted)</td>
                    </tr>
                  } @empty { <tr><td colspan="4" class="py-6 text-slate-500">No team members yet.</td></tr> }
                </tbody>
              </table>
            }

            @if (activeTab() === 'properties') {
              <table class="w-full text-sm">
                <thead class="text-xs uppercase text-slate-500"><tr><th class="text-left py-2">Title</th><th class="text-left">City</th><th class="text-left">Price</th><th class="text-left">Status</th></tr></thead>
                <tbody>
                  @for (p of d.properties; track p.id) {
                    <tr class="border-t border-slate-100">
                      <td class="py-2 font-medium">{{ p.title }}</td>
                      <td>{{ p.locality }}, {{ p.city }}</td>
                      <td>{{ p.price | inr }}</td>
                      <td>{{ propertyStatus(p.status) }}</td>
                    </tr>
                  } @empty { <tr><td colspan="4" class="py-6 text-slate-500">No properties added yet.</td></tr> }
                </tbody>
              </table>
            }

            @if (activeTab() === 'leads') {
              <table class="w-full text-sm">
                <thead class="text-xs uppercase text-slate-500"><tr><th class="text-left py-2">Customer</th><th class="text-left">Phone</th><th class="text-left">Status</th><th class="text-left">Value</th></tr></thead>
                <tbody>
                  @for (l of d.leads; track l.id) {
                    <tr class="border-t border-slate-100">
                      <td class="py-2 font-medium">{{ l.customerName }}</td>
                      <td>{{ l.phone }}</td>
                      <td>{{ leadStatus(l.status) }}</td>
                      <td>{{ (l.dealValue || l.budgetMax || 0) | inr }}</td>
                    </tr>
                  } @empty { <tr><td colspan="4" class="py-6 text-slate-500">No leads added yet.</td></tr> }
                </tbody>
              </table>
            }

            @if (activeTab() === 'followups') {
              <table class="w-full text-sm">
                <thead class="text-xs uppercase text-slate-500"><tr><th class="text-left py-2">Lead</th><th class="text-left">When</th><th class="text-left">Notes</th></tr></thead>
                <tbody>
                  @for (f of d.followUps; track f.id) {
                    <tr class="border-t border-slate-100">
                      <td class="py-2 font-medium">{{ f.leadCustomerName }}</td>
                      <td>{{ f.scheduledAt | date:'short' }}</td>
                      <td>{{ f.notes }}</td>
                    </tr>
                  } @empty { <tr><td colspan="3" class="py-6 text-slate-500">No follow-ups yet.</td></tr> }
                </tbody>
              </table>
            }

            @if (activeTab() === 'visits') {
              <table class="w-full text-sm">
                <thead class="text-xs uppercase text-slate-500"><tr><th class="text-left py-2">Lead</th><th class="text-left">Property</th><th class="text-left">When</th></tr></thead>
                <tbody>
                  @for (v of d.siteVisits; track v.id) {
                    <tr class="border-t border-slate-100">
                      <td class="py-2 font-medium">{{ v.leadCustomerName }}</td>
                      <td>{{ v.propertyTitle }}</td>
                      <td>{{ v.scheduledAt | date:'short' }}</td>
                    </tr>
                  } @empty { <tr><td colspan="3" class="py-6 text-slate-500">No site visits yet.</td></tr> }
                </tbody>
              </table>
            }
          </div>
        </div>
      </div>
    }
  `
})
export class SuperAdminComponent implements OnInit {
  analytics = signal<any>(null);
  tenants = signal<any[]>([]);
  search = signal('');
  detail = signal<any>(null);
  activeTab = signal('team');
  tabs = [
    { id: 'team', label: 'Team' },
    { id: 'properties', label: 'Properties' },
    { id: 'leads', label: 'Leads' },
    { id: 'followups', label: 'Follow-ups' },
    { id: 'visits', label: 'Site visits' }
  ];

  filteredTenants = computed(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.tenants();
    if (!q) return list;
    return list.filter(t =>
      (t.companyName || '').toLowerCase().includes(q) ||
      (t.email || '').toLowerCase().includes(q) ||
      (t.city || '').toLowerCase().includes(q)
    );
  });

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit() { this.load(); }

  load() {
    this.api.getSuperAdminAnalytics().subscribe(r => { if (r.success) this.analytics.set(r.data); });
    this.api.getSuperAdminTenants().subscribe(r => { if (r.success) this.tenants.set(r.data); });
  }

  copyInviteLink() {
    const url = `${window.location.origin}/auth/register`;
    navigator.clipboard.writeText(url).then(() => {
      this.snack.open('Share this link. Anyone can register a company and add their own leads and properties.', 'OK', { duration: 4000 });
    });
  }

  openCompany(id: string) {
    this.activeTab.set('team');
    this.api.getSuperAdminTenant(id).subscribe({
      next: r => { if (r.success) this.detail.set(r.data); },
      error: () => this.snack.open('Could not load company data', 'Close', { duration: 3000 })
    });
  }

  setStatus(id: string, status: number) {
    this.api.updateTenantStatus(id, status).subscribe(() => {
      this.snack.open('Company access updated', 'OK', { duration: 2500 });
      this.load();
    });
  }

  statusLabel(status: number) {
    return status === 2 ? 'Suspended' : status === 0 ? 'Trial' : status === 3 ? 'Expired' : 'Active';
  }

  statusClass(status: number) {
    return status === 2 ? 'bg-red-100 text-red-700' : status === 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700';
  }

  propertyStatus(status: number) {
    return ['Available', 'Reserved', 'Sold', 'Rented', 'Inactive'][status] || '—';
  }

  leadStatus(status: number) {
    return ['New', 'Contacted', 'Site visit', 'Negotiation', 'Converted', 'Lost'][status] || '—';
  }
}
