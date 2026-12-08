import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { InrCurrencyPipe } from '../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, MatIconModule, InrCurrencyPipe],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-navy-900">Reports & Analytics</h2>
          <p class="text-sm text-slate-500">Agent performance, property inventory & conversion reports</p>
        </div>
        <div class="flex gap-3">
          <button (click)="exportPdf()" class="px-4 py-2 rounded-lg navy-gradient text-white text-sm font-semibold flex items-center gap-2 cursor-pointer">
            <mat-icon class="!text-[18px]">picture_as_pdf</mat-icon> Export PDF
          </button>
          <button (click)="exportCsv()" class="px-4 py-2 rounded-lg border border-navy-800 text-navy-800 text-sm font-semibold flex items-center gap-2 cursor-pointer">
            <mat-icon class="!text-[18px]">table_view</mat-icon> Export Excel (CSV)
          </button>
        </div>
      </div>

      @if (report(); as rep) {
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <div class="px-5 py-4 border-b border-slate-200 font-bold text-navy-900">Agent Performance Report</div>
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th class="px-4 py-3">Agent</th>
                <th class="px-4 py-3">Total Leads</th>
                <th class="px-4 py-3">Hot Leads</th>
                <th class="px-4 py-3">Converted</th>
                <th class="px-4 py-3">Conversion %</th>
                <th class="px-4 py-3">Deal Value</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (a of rep.agentPerformance; track a.agentId) {
                <tr>
                  <td class="px-4 py-3 font-semibold text-navy-900">{{ a.agentName }}</td>
                  <td class="px-4 py-3">{{ a.totalLeads }}</td>
                  <td class="px-4 py-3 text-red-600 font-semibold">{{ a.hotLeads }}</td>
                  <td class="px-4 py-3 text-emerald-700 font-semibold">{{ a.convertedLeads }}</td>
                  <td class="px-4 py-3">{{ a.conversionRatePercent }}%</td>
                  <td class="px-4 py-3 font-medium">{{ a.totalDealValue | inr }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <div class="px-5 py-4 border-b border-slate-200 font-bold text-navy-900">Property Inventory Report</div>
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th class="px-4 py-3">Property Type</th>
                <th class="px-4 py-3">Total</th>
                <th class="px-4 py-3">Available</th>
                <th class="px-4 py-3">Sold / Rented</th>
                <th class="px-4 py-3">Average Price</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (p of rep.propertyBreakdown; track p.propertyType) {
                <tr>
                  <td class="px-4 py-3 font-semibold text-navy-900">{{ p.propertyType }}</td>
                  <td class="px-4 py-3">{{ p.totalCount }}</td>
                  <td class="px-4 py-3 text-emerald-700">{{ p.availableCount }}</td>
                  <td class="px-4 py-3">{{ p.soldOrRentedCount }}</td>
                  <td class="px-4 py-3 font-medium">{{ p.averagePrice | inr }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `
})
export class ReportsComponent implements OnInit {
  report = signal<any>(null);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getReportsOverview().subscribe(r => { if (r.success) this.report.set(r.data); });
  }

  exportPdf() {
    this.api.downloadReportPdf().subscribe(blob => this.downloadBlob(blob, 'PropertyPro-Report.pdf'));
  }

  exportCsv() {
    this.api.downloadReportCsv().subscribe(blob => this.downloadBlob(blob, 'PropertyPro-Report.csv'));
  }

  private downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
