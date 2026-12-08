import { Component, ElementRef, OnInit, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Chart, registerables } from 'chart.js';
import { ApiService } from '../../core/services/api.service';
import { DashboardSummary } from '../../core/models/crm.models';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatIconModule, InrCurrencyPipe],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-navy-900">Executive Dashboard</h2>
          <p class="text-sm text-slate-500">Live overview of properties, leads, site visits & revenue</p>
        </div>
      </div>

      @if (loading()) {
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="h-28 rounded-xl bg-white border border-slate-200 animate-pulse p-5"></div>
          }
        </div>
      } @else if (summary(); as s) {
        <!-- KPI Cards -->
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs font-medium text-slate-500">Total Properties</div>
            <div class="mt-2 text-2xl font-bold text-navy-900">{{ s.totalProperties }}</div>
            <div class="text-xs text-emerald-600 mt-1">{{ s.availableProperties }} available</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs font-medium text-slate-500">Active Leads</div>
            <div class="mt-2 text-2xl font-bold text-navy-900">{{ s.activeLeads }}</div>
            <div class="text-xs text-slate-500 mt-1">In pipeline</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs font-medium text-slate-500">Converted Leads</div>
            <div class="mt-2 text-2xl font-bold text-emerald-700">{{ s.convertedLeads }}</div>
            <div class="text-xs text-emerald-600 mt-1">{{ s.convertedRevenue | inr }} closed</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs font-medium text-slate-500">Pending Follow-ups</div>
            <div class="mt-2 text-2xl font-bold text-amber-600">{{ s.pendingFollowUps }}</div>
            <div class="text-xs text-slate-500 mt-1">Scheduled callbacks</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs font-medium text-slate-500">Site Visits</div>
            <div class="mt-2 text-2xl font-bold text-navy-700">{{ s.scheduledSiteVisits }}</div>
            <div class="text-xs text-slate-500 mt-1">Upcoming visits</div>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div class="text-xs font-medium text-slate-500">Pipeline Value</div>
            <div class="mt-2 text-xl font-bold text-navy-900">{{ s.totalPipelineValue | inr }}</div>
            <div class="text-xs text-slate-500 mt-1">Active opportunities</div>
          </div>
        </div>

        <!-- Charts -->
        <div class="grid lg:grid-cols-2 gap-6">
          <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 class="text-sm font-bold text-navy-900 mb-4">Monthly Lead & Conversion Trend</h3>
            <canvas #monthlyCanvas height="180"></canvas>
          </div>
          <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 class="text-sm font-bold text-navy-900 mb-4">Lead Pipeline Breakdown</h3>
            <canvas #pipelineCanvas height="180"></canvas>
          </div>
        </div>

        <!-- Recent Activities -->
        <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 class="text-sm font-bold text-navy-900 mb-4">Recent Activities</h3>
          @if (s.recentActivities.length === 0) {
            <p class="text-sm text-slate-500">No recent activities yet.</p>
          } @else {
            <div class="divide-y divide-slate-100">
              @for (act of s.recentActivities; track act.id) {
                <div class="py-3 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <span class="font-semibold text-navy-900">{{ act.userName }}</span>
                    <span class="text-slate-600"> — {{ act.description }}</span>
                  </div>
                  <span class="text-xs text-slate-400 whitespace-nowrap">{{ act.createdAt | date:'dd MMM, h:mm a' }}</span>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `
})
export class DashboardComponent implements OnInit {
  @ViewChild('monthlyCanvas') monthlyCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('pipelineCanvas') pipelineCanvas?: ElementRef<HTMLCanvasElement>;

  loading = signal(true);
  summary = signal<DashboardSummary | null>(null);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getDashboardSummary().subscribe({
      next: res => {
        this.loading.set(false);
        this.summary.set(res.data);
        setTimeout(() => this.renderCharts(res.data), 50);
      },
      error: () => this.loading.set(false)
    });
  }

  private renderCharts(data: DashboardSummary) {
    if (this.monthlyCanvas) {
      new Chart(this.monthlyCanvas.nativeElement, {
        type: 'bar',
        data: {
          labels: data.monthlyStats.map(m => m.month),
          datasets: [
            { label: 'New Leads', data: data.monthlyStats.map(m => m.newLeads), backgroundColor: '#1a3b66' },
            { label: 'Converted', data: data.monthlyStats.map(m => m.convertedLeads), backgroundColor: '#10b981' }
          ]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
      });
    }

    if (this.pipelineCanvas) {
      new Chart(this.pipelineCanvas.nativeElement, {
        type: 'doughnut',
        data: {
          labels: data.leadPipeline.map(p => p.status),
          datasets: [{
            data: data.leadPipeline.map(p => p.count),
            backgroundColor: ['#0f294a', '#2563eb', '#f59e0b', '#8b5cf6', '#10b981', '#ef4444']
          }]
        },
        options: { responsive: true, plugins: { legend: { position: 'right' } } }
      });
    }
  }
}
