import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatButtonModule],
  template: `
    <div class="min-h-screen flex bg-slate-50">
      <!-- Mobile backdrop -->
      @if (mobileOpen()) {
        <div class="fixed inset-0 bg-black/40 z-30 lg:hidden" (click)="mobileOpen.set(false)"></div>
      }

      <!-- Sidebar -->
      <aside [class]="'fixed lg:static inset-y-0 left-0 z-40 w-64 navy-gradient text-white flex flex-col transition-transform duration-200 ' + (mobileOpen() ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')">
        <div class="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div>
            <div class="text-lg font-bold tracking-tight">PropertyPro <span class="text-sky-300">CRM</span></div>
            <div class="text-xs text-slate-300 truncate max-w-[180px]">{{ auth.user()?.companyName || 'Platform Admin' }}</div>
          </div>
          <button class="lg:hidden text-white" (click)="mobileOpen.set(false)">
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto text-sm">
          @if (!auth.isSuperAdmin()) {
            <a routerLink="/app/dashboard" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
              <mat-icon class="!text-[20px]">dashboard</mat-icon> Dashboard
            </a>
            <a routerLink="/app/properties" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
              <mat-icon class="!text-[20px]">apartment</mat-icon> Properties
            </a>
            <a routerLink="/app/leads" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
              <mat-icon class="!text-[20px]">people</mat-icon> Leads & Pipeline
            </a>
            <a routerLink="/app/follow-ups" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
              <mat-icon class="!text-[20px]">phone_callback</mat-icon> Follow-ups
            </a>
            <a routerLink="/app/site-visits" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
              <mat-icon class="!text-[20px]">location_on</mat-icon> Site Visits
            </a>
            <a routerLink="/app/team" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
              <mat-icon class="!text-[20px]">badge</mat-icon> Team
            </a>
            <a routerLink="/app/reports" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
              <mat-icon class="!text-[20px]">bar_chart</mat-icon> Reports
            </a>
            @if (auth.isCompanyAdmin()) {
              <a routerLink="/app/subscriptions" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
                <mat-icon class="!text-[20px]">credit_card</mat-icon> Subscription
              </a>
            }
          } @else {
            <a routerLink="/app/super-admin" routerLinkActive="bg-white/15 text-white font-semibold" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 transition">
              <mat-icon class="!text-[20px]">admin_panel_settings</mat-icon> Head Office
            </a>
          }
        </nav>

        <div class="p-4 border-t border-white/10">
          <div class="flex items-center justify-between mb-3">
            <div class="min-w-0">
              <div class="text-sm font-medium truncate">{{ auth.user()?.fullName }}</div>
              <div class="text-xs text-sky-300">{{ auth.user()?.planName || 'Super Admin' }}</div>
            </div>
          </div>
          <button (click)="auth.logout()" class="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium transition cursor-pointer">
            <mat-icon class="!text-[16px]">logout</mat-icon> Logout
          </button>
        </div>
      </aside>

      <!-- Main content -->
      <div class="flex-1 flex flex-col min-w-0">
        <header class="bg-white border-b border-slate-200 px-4 lg:px-8 py-3.5 flex items-center justify-between sticky top-0 z-20">
          <div class="flex items-center gap-3">
            <button class="lg:hidden p-1.5 rounded-lg hover:bg-slate-100" (click)="mobileOpen.set(true)">
              <mat-icon>menu</mat-icon>
            </button>
            <h1 class="text-base font-semibold text-navy-900">{{ auth.isSuperAdmin() ? 'Platform Head Office' : 'Real Estate Workspace' }}</h1>
          </div>
          <div class="flex items-center gap-3 text-sm">
            <span class="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-navy-50 text-navy-800 border border-slate-200">
              {{ auth.user()?.email }}
            </span>
          </div>
        </header>

        <main class="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <router-outlet />
        </main>
      </div>
    </div>
  `
})
export class AdminLayoutComponent {
  mobileOpen = signal(false);
  constructor(public auth: AuthService) {}
}
