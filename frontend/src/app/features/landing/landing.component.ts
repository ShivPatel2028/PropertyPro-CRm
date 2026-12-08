import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { SubscriptionPlan } from '../../core/models/crm.models';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-white text-slate-900">
      <!-- Navbar -->
      <header class="border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur z-30">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <div class="w-9 h-9 rounded-lg navy-gradient flex items-center justify-center text-white font-bold">P</div>
            <span class="text-xl font-bold text-navy-900">PropertyPro <span class="text-navy-600">CRM</span></span>
          </div>
          <div class="flex items-center gap-4">
            <a href="#features" class="hidden sm:inline text-sm font-medium text-slate-600 hover:text-navy-800">Features</a>
            <a href="#pricing" class="hidden sm:inline text-sm font-medium text-slate-600 hover:text-navy-800">Pricing</a>
            <a routerLink="/auth/login" class="text-sm font-semibold text-navy-800 hover:text-navy-600">Login</a>
            <a routerLink="/auth/register" class="px-4 py-2 rounded-lg navy-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95">
              Start Free Trial
            </a>
          </div>
        </div>
      </header>

      <!-- Hero -->
      <section class="navy-gradient text-white py-20 lg:py-28">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span class="inline-block px-3 py-1 rounded-full bg-white/10 text-sky-200 text-xs font-semibold mb-5">
            Built for Indian Property Dealers, Brokers & Builders
          </span>
          <h1 class="text-4xl lg:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            Close More Real Estate Deals With Zero Lead Leakage
          </h1>
          <p class="mt-6 text-lg text-slate-200 max-w-2xl mx-auto">
            Manage properties, track Hot/Warm/Cold leads, schedule site visits, automate follow-ups, and monitor agent performance in one multi-tenant SaaS CRM.
          </p>
          <div class="mt-10 flex flex-wrap justify-center gap-4">
            <a routerLink="/auth/register" class="px-7 py-3.5 rounded-xl bg-white text-navy-900 font-bold shadow-lg hover:bg-slate-100 transition">
              Register Your Company Free (14 Days)
            </a>
            <a routerLink="/auth/login" class="px-7 py-3.5 rounded-xl border border-white/30 text-white font-semibold hover:bg-white/10 transition">
              Live Demo Login
            </a>
          </div>
        </div>
      </section>

      <!-- Features -->
      <section id="features" class="py-20 bg-slate-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-14">
            <h2 class="text-3xl font-bold text-navy-900">Everything Your Real Estate Business Needs</h2>
            <p class="mt-2 text-slate-600">Designed around Indian real estate workflows, RERA compliance & ₹ INR pricing.</p>
          </div>
          <div class="grid md:grid-cols-3 gap-6">
            @for (f of features; track f.title) {
              <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div class="w-11 h-11 rounded-xl bg-navy-50 text-navy-800 flex items-center justify-center mb-4">
                  <mat-icon>{{ f.icon }}</mat-icon>
                </div>
                <h3 class="text-lg font-bold text-navy-900">{{ f.title }}</h3>
                <p class="mt-2 text-sm text-slate-600">{{ f.desc }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Pricing -->
      <section id="pricing" class="py-20 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-14">
            <h2 class="text-3xl font-bold text-navy-900">Simple, Transparent Pricing (INR)</h2>
            <p class="mt-2 text-slate-600">Start with a 14-day free trial. Upgrade anytime via Razorpay.</p>
          </div>
          <div class="grid md:grid-cols-4 gap-6">
            @for (plan of plans(); track plan.code) {
              <div class="rounded-2xl border p-6 flex flex-col justify-between" [class.border-navy-800]="plan.code === 'PROFESSIONAL'" [class.shadow-lg]="plan.code === 'PROFESSIONAL'" [class.border-slate-200]="plan.code !== 'PROFESSIONAL'">
                <div>
                  <div class="text-sm font-bold text-navy-700 uppercase">{{ plan.name }}</div>
                  <div class="mt-3 text-3xl font-extrabold text-navy-900">
                    ₹{{ plan.monthlyPriceInr | number:'1.0-0' }}<span class="text-sm font-normal text-slate-500">/mo</span>
                  </div>
                  <p class="mt-2 text-xs text-slate-500">{{ plan.description }}</p>
                  <ul class="mt-6 space-y-2.5 text-sm text-slate-700">
                    <li>• Up to {{ plan.maxUsers }} Team Members</li>
                    <li>• Up to {{ plan.maxProperties }} Properties</li>
                    <li>• Up to {{ plan.maxLeads }} Leads</li>
                    <li>• {{ plan.hasAdvancedReports ? 'PDF & Excel Reports' : 'Basic Analytics' }}</li>
                    <li>• {{ plan.hasWhatsAppIntegration ? 'WhatsApp Integration' : 'Email Reminders' }}</li>
                  </ul>
                </div>
                <a [routerLink]="['/auth/register']" [queryParams]="{ plan: plan.code }" class="mt-8 block text-center py-2.5 rounded-xl font-semibold text-sm navy-gradient text-white hover:opacity-95">
                  Choose {{ plan.name }}
                </a>
              </div>
            }
          </div>
        </div>
      </section>

      <footer class="bg-navy-900 text-slate-300 py-8 text-center text-sm">
        © 2026 PropertyPro CRM • Multi-Tenant Real Estate SaaS Platform
      </footer>
    </div>
  `
})
export class LandingComponent implements OnInit {
  plans = signal<SubscriptionPlan[]>([
    { id: '1', name: 'Free Trial', code: 'TRIAL', description: '14-day free trial', monthlyPriceInr: 0, yearlyPriceInr: 0, maxUsers: 3, maxProperties: 25, maxLeads: 100, hasWhatsAppIntegration: false, hasAdvancedReports: false, isActive: true },
    { id: '2', name: 'Starter', code: 'STARTER', description: 'For independent agents', monthlyPriceInr: 999, yearlyPriceInr: 9990, maxUsers: 5, maxProperties: 100, maxLeads: 1000, hasWhatsAppIntegration: false, hasAdvancedReports: true, isActive: true },
    { id: '3', name: 'Professional', code: 'PROFESSIONAL', description: 'For growing agencies', monthlyPriceInr: 2499, yearlyPriceInr: 24990, maxUsers: 20, maxProperties: 500, maxLeads: 10000, hasWhatsAppIntegration: true, hasAdvancedReports: true, isActive: true },
    { id: '4', name: 'Business', code: 'BUSINESS', description: 'For builders & developers', monthlyPriceInr: 4999, yearlyPriceInr: 49990, maxUsers: 100, maxProperties: 5000, maxLeads: 100000, hasWhatsAppIntegration: true, hasAdvancedReports: true, isActive: true }
  ]);

  features = [
    { icon: 'apartment', title: 'Property Inventory & Photos', desc: 'List flats, villas, plots & commercial spaces with RERA IDs, locality, pricing & multi-image uploads.' },
    { icon: 'trending_up', title: 'Hot/Warm/Cold Lead Pipeline', desc: 'Capture leads from MagicBricks, 99acres & website, assign agents, and track every stage.' },
    { icon: 'event_available', title: 'Follow-ups & Site Visits', desc: 'Schedule calls and property visits, record customer feedback, and never miss a callback.' },
    { icon: 'groups', title: 'Team & Role Control', desc: 'Manage Company Admins and Sales Agents with isolated workspaces and conversion tracking.' },
    { icon: 'picture_as_pdf', title: 'PDF & Excel Reports', desc: 'Export monthly sales, agent performance, and inventory reports in one click.' },
    { icon: 'security', title: 'Multi-Tenant SaaS Ready', desc: 'Complete tenant isolation, subscription limits, Razorpay billing, and Super Admin panel.' }
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getPlans().subscribe({
      next: res => { if (res.success && res.data?.length) this.plans.set(res.data); },
      error: () => {}
    });
  }
}
